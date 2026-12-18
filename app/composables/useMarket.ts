import { inject, provide, type InjectionKey } from 'vue'
import { cartLines, updateCart } from '#shared/catalog.mjs'
import { readCartSnapshot, writeCartSnapshot, applyOrderToCart } from '#shared/cart-storage.mjs'
import { groupDeliveryZones } from '#shared/delivery-zones.mjs'

export type Product = { id: number; name: string; category: string; unit: string; description: string; price_minor: number; image_url: string | null; available: boolean }
export type DeliveryAddress = { recipient: string; phone: string; address_line: string; zone_id: number }
export type Address = Omit<DeliveryAddress, 'zone_id'> & { zone_id?: number; city: string; area?: string; delivery_estimate?: string | null }
export type DeliveryZone = { id: number; city: string; area: string; fee_minor: number; estimate: string | null }
type CheckoutConfig = { enabled: boolean; password_reset_enabled?: boolean; accepting_orders?: boolean; delivery_zones?: DeliveryZone[] }
export type Customer = { id: number; name: string; email: string; address: Address | null }
export type OrderLine = { product_id: number; name: string; quantity: number; unit_price_minor: number; line_total_minor: number }
export type Bill = { lines: OrderLine[]; subtotal_minor: number; delivery_fee_minor: number; total_minor: number; address: Address }
export type Order = Bill & { reference: string; status: string; created_at: string; expires_at: string; shipment?: { handed_over_at: string; tracking_reference: string | null } | null; refunded_minor?: number }
export type CheckoutItem = { product_id: number; quantity: number; expected_price_minor: number | null; name: string }
export type Quote = Bill & { ready: boolean; quote_token: string | null; issues: { product_id: number; name?: string; reason: string }[]; changes: { name: string; old_minor: number; new_minor: number }[] }
export type Attempt = { attempt_id: string; quote_token: string }
type CustomerState = 'loading' | 'unavailable' | 'disabled' | 'guest' | 'authenticated'
type RequestOptions = { method?: 'GET' | 'POST' | 'PUT'; body?: Record<string, unknown>; query?: Record<string, string | number> }

export function customerError(err: unknown, fallback = 'Could not complete that request. Try again.') {
  const error = err as { data?: { errors?: Record<string, string[]>; message?: unknown } } | undefined
  const first = Object.values(error?.data?.errors ?? {}).flat()[0]
  return typeof first === 'string' ? first : typeof error?.data?.message === 'string' ? error.data.message : fallback
}
export function customerStatus(err: unknown) {
  return (err as { response?: { status?: number }; statusCode?: number } | undefined)?.response?.status ??
    (err as { statusCode?: number } | undefined)?.statusCode
}

function marketState() {
  const quantities = ref<Record<number, number>>({})
  const ids = computed(() => Object.keys(quantities.value).join(','))
  // The initial, empty lookup tells us the mode without loading the catalog.
  const { data } = useLazyFetch<{ demo: boolean }>('/api/catalog', { key: 'market-mode', query: { view: 'items' } })
  const mode = computed(() => data.value ? (data.value.demo ? 'demo' : 'connected') : '')
  const error = shallowRef<unknown>()
  const lookedUp = shallowRef<{ ids: string; products: Product[] }>()
  let lookupVersion = 0
  const cartLookupReady = computed(() => !ids.value || lookedUp.value?.ids === ids.value)
  const products = computed(() => cartLookupReady.value ? lookedUp.value?.products ?? [] : [])
  async function refresh() {
    const version = ++lookupVersion
    const requested = ids.value
    error.value = undefined
    lookedUp.value = undefined
    if (!requested) return
    try {
      const result = await $fetch<{ ids: string; products: Product[] }>('/api/catalog', { query: { view: 'items', ids: requested } })
      if (version !== lookupVersion || requested !== ids.value) return
      if (result.ids !== requested) throw new Error('Unexpected catalog lookup')
      lookedUp.value = result
    } catch (err) {
      if (version === lookupVersion && requested === ids.value) error.value = err
    }
  }
  const cartReady = ref(false)
  const cart = computed(() => cartLines(products.value, quantities.value) as (Product & { quantity: number })[])
  const count = computed(() => Object.values(quantities.value).reduce((sum, q) => sum + q, 0))
  const subtotal = computed(() => cart.value.filter(p => p.available).reduce((sum, p) => sum + p.quantity * p.price_minor, 0))
  const items = computed<CheckoutItem[]>(() => Object.entries(quantities.value).map(([id, quantity]) => {
    const product = products.value.find(p => p.id === Number(id))
    return { product_id: Number(id), quantity, expected_price_minor: product?.price_minor ?? null, name: product?.name ?? 'Product #' + id }
  }))
  const missingItems = computed(() => items.value.filter(i => i.expected_price_minor === null))
  const announcement = ref('')
  const brokenImages = ref<Record<string, boolean>>({})
  const imageAvailable = (p: Product) => p.image_url && !brokenImages.value[p.image_url]
  function hideBrokenImage(p: Product) { if (p.image_url) brokenImages.value[p.image_url] = true }

  let storageKey = ''
  let ordersApplied: string[] = []
  let storageAvailable = true
  function currentSnapshot() {
    if (storageAvailable && storageKey) {
      try { return readCartSnapshot(localStorage.getItem(storageKey)) }
      catch { storageAvailable = false }
    }
    return { quantities: quantities.value, orders: ordersApplied }
  }
  type CartSnapshot = ReturnType<typeof currentSnapshot>
  function applySnapshot(snapshot: CartSnapshot) {
    if (JSON.stringify(quantities.value) !== JSON.stringify(snapshot.quantities)) quantities.value = snapshot.quantities
    ordersApplied = snapshot.orders
  }
  function loadCart(currentMode: string) {
    if (!currentMode) return
    const key = 'market-select-cart-' + currentMode
    if (key === storageKey) return
    storageKey = key
    quantities.value = {}
    ordersApplied = []
    applySnapshot(currentSnapshot())
    cartReady.value = true
  }
  function syncCart() { if (storageKey) applySnapshot(currentSnapshot()) }
  function handleCartStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) syncCart()
  }
  async function editCart<T>(edit: (snapshot: CartSnapshot) => [CartSnapshot, T]) {
    const key = storageKey
    if (!key) return
    const run = () => {
      if (key !== storageKey) return
      // Re-read inside the lock rather than saving a possibly stale tab snapshot.
      const [next, result] = edit(currentSnapshot())
      applySnapshot(next)
      if (storageAvailable) {
        try { localStorage.setItem(key, writeCartSnapshot(next)) }
        catch { storageAvailable = false }
      }
      return result
    }
    // Local HTTP browsers without Web Locks still re-read before every edit.
    return navigator.locks ? navigator.locks.request(key, run) : run()
  }
  function removeItem(id: number) {
    return editCart(snapshot => {
      const remaining = { ...snapshot.quantities }
      delete remaining[id]
      return [{ ...snapshot, quantities: remaining }, undefined]
    })
  }
  async function change(p: Pick<Product, 'id' | 'name' | 'available'>, delta: number) {
    const added = await editCart(snapshot => {
      const next = updateCart(snapshot.quantities, p, delta)
      const quantity = next[p.id] || 0
      announcement.value = p.name + ': ' + quantity + ' in cart'
      return [{ ...snapshot, quantities: next }, quantity - (snapshot.quantities[p.id] || 0)]
    })
    return added ?? 0
  }
  async function onOrdered(order: Order) {
    await editCart(snapshot => [applyOrderToCart(snapshot, order), undefined])
    void refresh()
  }

  const customer = shallowRef<Customer | null>(null)
  const customerState = ref<CustomerState>('loading')
  const checkoutEnabled = ref(false)
  const passwordResetEnabled = ref(false)
  const storeAccepting = ref(false)
  const deliveryCities = shallowRef<ReturnType<typeof groupDeliveryZones>>([])
  const deliveryZones = computed<DeliveryZone[]>(() => deliveryCities.value.flatMap(city => city.zones))
  const acceptingOrders = computed(() => storeAccepting.value && deliveryZones.value.length > 0 && !deliveryError.value)
  const deliveryError = ref(false)
  const deliveryLoading = ref(false)
  function applyDelivery(config: CheckoutConfig) {
    deliveryCities.value = groupDeliveryZones(config.delivery_zones)
    storeAccepting.value = config.accepting_orders === true
  }
  async function refreshDelivery() {
    if (deliveryLoading.value) return
    deliveryLoading.value = true
    deliveryError.value = false
    try { applyDelivery(await $fetch<CheckoutConfig>('/api/customer/status')) }
    catch { storeAccepting.value = false; deliveryError.value = true }
    finally { deliveryLoading.value = false }
  }
  let identityRevision = 0
  function setCustomer(value: Customer | null) {
    if (value?.id !== customer.value?.id) identityRevision++
    customer.value = value
    customerState.value = value ? 'authenticated' : 'guest'
  }
  async function checkSession() {
    const revision = ++identityRevision
    customerState.value = 'loading'
    try {
      const config = await $fetch<CheckoutConfig>('/api/customer/status')
      if (revision !== identityRevision) return
      checkoutEnabled.value = config.enabled
      applyDelivery(config)
      passwordResetEnabled.value = config.enabled && config.password_reset_enabled === true
      if (!config.enabled) {
        customer.value = null
        customerState.value = 'disabled'
        return
      }
      const session = await $fetch<{ customer: Customer | null }>('/api/customer/session')
      if (revision !== identityRevision) return
      setCustomer(session.customer)
    } catch {
      if (revision !== identityRevision) return
      customer.value = null
      checkoutEnabled.value = false
      passwordResetEnabled.value = false
      storeAccepting.value = false
      customerState.value = 'unavailable'
    }
  }
  async function customerRequest<T>(path: string, options?: RequestOptions) {
    const revision = identityRevision
    try { return await $fetch<T>('/api/customer/' + path, options) }
    catch (err) {
      if (customerStatus(err) === 401 && revision === identityRevision && customer.value) setCustomer(null)
      throw err
    }
  }

  onMounted(() => {
    watch(ids, refresh, { immediate: true })
    loadCart(mode.value)
    watch(mode, loadCart)
    window.addEventListener('storage', handleCartStorage)
    window.addEventListener('focus', syncCart)
    void checkSession()
  })
  onBeforeUnmount(() => {
    lookupVersion++
    window.removeEventListener('storage', handleCartStorage)
    window.removeEventListener('focus', syncCart)
  })
  return { data, error, refresh, cartLookupReady, quantities, count, cart, items, missingItems, subtotal, cartReady,
    announcement, imageAvailable, hideBrokenImage, change, removeItem, syncCart, onOrdered,
    customer, customerState, checkoutEnabled, passwordResetEnabled, acceptingOrders, deliveryCities, deliveryZones, deliveryError, deliveryLoading, refreshDelivery, setCustomer, checkSession, customerRequest }
}

const marketKey: InjectionKey<ReturnType<typeof marketState>> = Symbol('Market Select')
export function provideMarket() {
  const market = marketState()
  provide(marketKey, market)
  return market
}
export function useMarket() {
  const market = inject(marketKey)
  if (!market) throw new Error('Market Select pages require the storefront layout.')
  return market
}
