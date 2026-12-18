import { inject, provide, type InjectionKey } from 'vue'
import type { Product } from '~/composables/useMarket'

type WishlistResponse = { ids: number[]; products: Product[] }
type Market = ReturnType<typeof useMarket>
type State = 'idle' | 'pending' | 'ready' | 'unavailable'

function wishlistState({ customer, customerState, customerRequest }: Market) {
  const ids = shallowRef<number[]>([])
  const products = shallowRef<Product[]>([])
  const state = ref<State>('idle')
  const pending = reactive(new Set<number>())
  let version = 0
  const owner = computed(() => customerState.value === 'authenticated' ? customer.value?.id : undefined)

  async function load() {
    const id = owner.value
    if (!id || pending.size) return
    const ticket = ++version
    state.value = 'pending'
    try {
      const result = await customerRequest<WishlistResponse>('wishlist')
      if (ticket !== version || owner.value !== id) return
      ids.value = result.ids
      products.value = result.products
      state.value = 'ready'
    } catch {
      if (ticket === version && owner.value === id) state.value = 'unavailable'
    }
  }

  watch(owner, () => {
    version++
    ids.value = []
    products.value = []
    pending.clear()
    state.value = 'idle'
    if (owner.value) void load()
  }, { flush: 'sync' })

  async function setSaved(productId: number, saved: boolean, product?: Product) {
    const id = owner.value
    if (!id || state.value !== 'ready' || pending.has(productId)) return false
    pending.add(productId)
    try {
      const result = await customerRequest<{ id: number; saved: boolean }>('wishlist/' + productId, {
        method: 'PUT', body: { saved },
      })
      if (owner.value !== id) return false
      if (result.id !== productId || result.saved !== saved) throw Error('Could not verify the wishlist update.')
      ids.value = saved ? [...new Set([...ids.value, productId])] : ids.value.filter(p => p !== productId)
      if (saved && product) products.value = [...products.value.filter(p => p.id !== productId), product]
      if (!saved) products.value = products.value.filter(p => p.id !== productId)
      return true
    } finally {
      if (owner.value === id) pending.delete(productId)
    }
  }

  return { ids, products, state, pending, load, setSaved }
}

const wishlistKey: InjectionKey<ReturnType<typeof wishlistState>> = Symbol('Customer wishlist')
export function provideWishlist(market: Market) {
  const wishlist = wishlistState(market)
  provide(wishlistKey, wishlist)
  return wishlist
}
export function useWishlist() {
  const wishlist = inject(wishlistKey)
  if (!wishlist) throw Error('Wishlist requires the storefront layout.')
  return wishlist
}
