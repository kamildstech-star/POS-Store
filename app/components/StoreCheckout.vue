<script setup lang="ts">
import { checkoutAttempt, restoreCheckoutAttempt, validOrderReference } from '#shared/customer-flow.mjs'
import type { DeliveryAddress, Attempt, Customer, Order, Quote } from '~/composables/useMarket'
const { customer, customerRequest, setCustomer, items, cartReady, cartLookupReady, error: catalogError, refresh, removeItem, change, syncCart, onOrdered, acceptingOrders, deliveryZones, deliveryError, deliveryLoading, refreshDelivery } = useMarket()
const router = useRouter()
const addressSection = ref<HTMLElement>()
const zoneId = ref<number | ''>('')
const savedAddress = computed(() => customer.value?.address)
const savedZone = computed(() => deliveryZones.value.find(zone => zone.id === savedAddress.value?.zone_id))
const addressChoice = ref<'saved' | 'new'>('saved')
const useSaved = computed(() => Boolean(savedZone.value && savedAddress.value && addressChoice.value === 'saved'))
const saveAsDefault = ref(false)
const selectedZone = computed(() => useSaved.value ? savedZone.value : deliveryZones.value.find(zone => zone.id === zoneId.value))
function pickAddress(choice: 'saved' | 'new') {
  addressChoice.value = choice
  saveAsDefault.value = false
  quote.value = undefined
}
function reviewSavedAddress() {
  const address = savedAddress.value, zone = savedZone.value
  if (!address || !zone || !useSaved.value) return
  return review({ recipient: address.recipient, phone: address.phone, address_line: address.address_line, zone_id: zone.id })
}
function editAddress() {
  quote.value = undefined
  if (useSaved.value) pickAddress('new')
  void nextTick(() => addressSection.value?.querySelector<HTMLSelectElement>('select')?.focus())
}
function maskedPhone(phone: string) {
  return '•••• ' + phone.replace(/\D/g, '').slice(-4)
}
const quote = shallowRef<Quote>()
let reviewedCart = ''
function quoteItems() { return items.value.map(({ name, ...item }) => item) }
function cartFingerprint() { return JSON.stringify(quoteItems()) }
async function decrease(item: { product_id: number; name: string }) {
  if (busy.value || attempt.value) return
  await change({ id: item.product_id, name: item.name, available: false }, -1)
  message.value = 'Quantity updated. Review your COD total again.'
}
const attempt = shallowRef<Attempt>()
const ready = ref(false)
const busy = ref(false)
const placing = ref(false)
const message = ref('')
let storageKey = ''
function loadAttempt() {
  const id = customer.value?.id
  storageKey = id ? 'market-select-cod-' + id : ''
  pickAddress('saved')
  attempt.value = undefined
  quote.value = undefined
  if (storageKey) try { attempt.value = restoreCheckoutAttempt(localStorage.getItem(storageKey)) } catch {}
  ready.value = true
}
onMounted(() => { void refreshDelivery(); loadAttempt(); watch(() => customer.value?.id, loadAttempt) })
watch(items, () => { if (!attempt.value) quote.value = undefined })
watch(() => JSON.stringify(selectedZone.value), () => { if (!attempt.value && !busy.value) quote.value = undefined })
onBeforeRouteLeave(() => !placing.value)

function saveAttempt(key: string, value?: Attempt) {
  if (key === storageKey) attempt.value = value
  if (!key) return
  // Opaque attempt identifiers only. Never persist addresses or credentials.
  try { if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key) } catch {}
}
async function review(address: DeliveryAddress) {
  syncCart()
  if (busy.value || !acceptingOrders.value || !cartReady.value || !cartLookupReady.value || !items.value.length || !customer.value || attempt.value) return
  const id = customer.value.id
  const lines = quoteItems()
  const fingerprint = JSON.stringify(lines)
  busy.value = true
  message.value = ''
  quote.value = undefined
  try {
    const reviewed = await customerRequest<Quote & { address_mode?: string }>('quote', {
      method: 'POST', body: { delivery_address: address, save_as_default: !useSaved.value && saveAsDefault.value, items: lines },
    })
    if (reviewed.address_mode !== 'order') {
      message.value = 'This checkout needs the updated Laravel backend before it can review an order address.'
      return
    }
    syncCart()
    if (customer.value?.id === id && fingerprint === cartFingerprint()) {
      reviewedCart = fingerprint
      quote.value = reviewed
    } else if (customer.value?.id === id) message.value = 'Your cart changed. Review your COD total again.'
  } catch (error) { message.value = customerError(error); void refreshDelivery() }
  finally { busy.value = false }
}
async function place() {
  if (busy.value || !customer.value) return
  if (!attempt.value) {
    syncCart()
    if (!cartLookupReady.value || reviewedCart !== cartFingerprint()) {
      quote.value = undefined
      message.value = 'Your cart changed. Review your COD total again.'
      return
    }
  }
  const key = storageKey
  const id = customer.value.id
  const reviewedDefaultChange = !attempt.value && !useSaved.value && saveAsDefault.value
  let current: Attempt | undefined
  try {
    current = checkoutAttempt(attempt.value, quote.value?.quote_token)
  } catch (error) {
    message.value = error instanceof Error ? error.message : 'Could not prepare your order. Try again over HTTPS.'
    return
  }
  if (!current) return
  busy.value = true
  placing.value = true
  message.value = ''
  saveAttempt(key, current)
  try {
    const data = await customerRequest<{ order: Order; customer?: Customer }>('orders', { method: 'POST', body: current })
    if (!validOrderReference(data.order?.reference)) throw Error('Invalid order reference')
    if (customer.value?.id !== id) return
    if (data.customer?.id === id) setCustomer(data.customer)
    await onOrdered(data.order)
    saveAttempt(key)
    quote.value = undefined
    placing.value = false
    await router.replace('/my-orders/' + data.order.reference)
  } catch (error) {
    if (customer.value?.id !== id) return
    message.value = customerError(error, 'Order placement could not be confirmed. Check or retry the original attempt.')
    if (customerStatus(error) === 409) {
      saveAttempt(key)
      quote.value = undefined
      saveAsDefault.value = false
      void refreshDelivery()
      if (reviewedDefaultChange) {
        message.value += ' Saving this address as your default has been unchecked. Select it again only if you want to replace your saved address.'
        try {
          const session = await customerRequest<{ customer: Customer | null }>('session')
          if (customer.value?.id === id && session.customer?.id === id) setCustomer(session.customer)
        } catch { /* Keep the option unchecked if the saved address could not be refreshed. */ }
      }
    }
  } finally { placing.value = false; busy.value = false }
}
</script>
<template>
  <div class="checkout-panel" :aria-busy="busy">
    <p v-if="message" class="notice" role="alert">{{ message }}</p>
    <p v-if="!ready" class="market-panel" role="status">Checking your checkout…</p>
    <div v-else-if="attempt && !placing" class="market-panel gate-panel">
      <h2>Check your order</h2><p>There is an unfinished checkout attempt on this browser. Check or retry it without creating another order.</p>
      <button class="primary" type="button" :disabled="busy" @click="place">Check or retry original order</button>
    </div>
    <div v-else-if="catalogError" class="market-panel gate-panel"><p role="alert">Could not check your cart against the catalog.</p><button class="primary" type="button" @click="() => refresh()">Try again</button></div>
    <p v-else-if="!cartReady || (items.length && !cartLookupReady)" class="market-panel" role="status">Loading your cart…</p>
    <div v-else-if="!items.length" class="market-panel gate-panel"><h2>Your cart is empty</h2><NuxtLink class="primary" to="/?all=1#catalog">Shop groceries</NuxtLink></div>
    <div v-else-if="!acceptingOrders" class="market-panel gate-panel">
      <h2>{{ deliveryError ? 'Could not check delivery' : deliveryLoading ? 'Checking delivery availability' : deliveryZones.length ? 'New orders are paused' : 'Delivery is unavailable' }}</h2>
      <p>Your cart is saved. You can still see your existing orders.</p>
      <div class="market-actions"><NuxtLink class="primary" to="/my-orders">My Orders</NuxtLink>
        <button class="text-link" type="button" :disabled="deliveryLoading" @click="refreshDelivery">Check availability</button></div>
    </div>
    <div v-else class="market-columns checkout-columns">
      <section ref="addressSection" class="market-panel address-card"><h2>Delivery address</h2>
        <div v-if="savedZone" class="checkout-nav" role="group" aria-label="Choose delivery address">
          <button type="button" class="text-link" :aria-pressed="useSaved" :disabled="busy" @click="pickAddress('saved')">Use saved address</button>
          <button type="button" class="text-link" :aria-pressed="!useSaved" :disabled="busy" @click="pickAddress('new')">Deliver to another address</button>
        </div>
        <div v-if="useSaved && savedAddress && savedZone" class="quoted-address">
          <strong>{{ savedAddress.recipient }}</strong>
          <p>{{ savedAddress.address_line }}<br>{{ savedZone.area }}, {{ savedZone.city }}</p>
          <p>Phone {{ maskedPhone(savedAddress.phone) }}</p>
          <button type="button" class="primary" :disabled="busy || deliveryLoading" @click="reviewSavedAddress">Review COD total</button>
        </div>
        <template v-else>
          <p v-if="savedAddress && !savedZone" class="notice">Your saved delivery area is unavailable. Choose an active city and area.</p>
          <DeliveryAddressForm v-model:zone-id="zoneId" new-address :busy="busy" submit-label="Review COD total" @save="review" @edit="quote = undefined">
            <label class="checkout-default-toggle">
              <input v-model="saveAsDefault" type="checkbox" @change="quote = undefined">
              <span>Save as my default address</span>
            </label>
            <p class="muted">{{ saveAsDefault ? 'Saved to your account only after you confirm the order.' : 'This address will be used for this order only.' }}</p>
          </DeliveryAddressForm>
        </template>
      </section>
      <aside class="market-panel market-summary checkout-review" aria-label="Review your order">
        <h2>Order review</h2>
        <template v-if="quote">
          <ul v-if="quote.issues.length" class="cart-list">
            <li v-for="issue in quote.issues" :key="issue.product_id">
              <span>{{ issue.name || items.find(item => item.product_id === issue.product_id)?.name }}: {{ issue.reason === 'insufficient_stock' ? 'not enough stock for this quantity' : 'no longer sold online' }}</span>
              <div class="checkout-quantity">
                <button v-if="issue.reason === 'insufficient_stock' && (items.find(i => i.product_id === issue.product_id)?.quantity || 0) > 1"
                  class="text-link" type="button" :disabled="busy"
                  @click="decrease({ product_id: issue.product_id, name: issue.name || items.find(i => i.product_id === issue.product_id)?.name || 'Product' })">Reduce by 1</button>
                <button class="text-link" type="button" :disabled="busy" @click="removeItem(issue.product_id)">Remove</button>
              </div>
            </li>
          </ul>
          <p v-for="change in quote.changes" :key="change.name" class="notice">{{ change.name }} price changed from {{ orderMoney(change.old_minor) }} to {{ orderMoney(change.new_minor) }}.</p>
          <ul class="cart-list"><li v-for="line in quote.lines" :key="line.product_id">{{ line.quantity }} × {{ line.name }} <strong>{{ orderMoney(line.line_total_minor) }}</strong></li></ul>
          <section class="quoted-address" aria-label="Confirmed delivery destination">
            <h3>Deliver to</h3>
            <strong>{{ quote.address.recipient }}</strong>
            <p>{{ quote.address.address_line }}<br>{{ [quote.address.area, quote.address.city].filter(Boolean).join(', ') }}</p>
            <p>Phone {{ maskedPhone(quote.address.phone) }}<template v-if="quote.address.delivery_estimate"> · {{ quote.address.delivery_estimate }}</template></p>
            <button class="text-link" type="button" :disabled="busy" @click="editAddress">Edit address</button>
          </section>
          <p class="total"><span>Items subtotal</span><span>{{ orderMoney(quote.subtotal_minor) }}</span></p>
          <p class="total"><span>Delivery charge</span><span>{{ orderMoney(quote.delivery_fee_minor) }}</span></p>
          <p class="total"><span>{{ quote.ready ? 'Total due on delivery' : 'Estimated total for available items' }}</span><strong>{{ orderMoney(quote.total_minor) }}</strong></p>
          <button v-if="quote.ready" class="primary" type="button" :disabled="busy" @click="place">Confirm Cash on Delivery order</button>
          <p v-else class="muted">Reduce the quantity or remove the affected items, then review again.</p>
        </template>
        <template v-else>
          <p class="muted">Review your delivery address to check the latest prices, stock and delivery fee before placing the order.</p>
          <ul class="cart-list"><li v-for="item in items" :key="item.product_id">
            <span>{{ item.quantity }} × {{ item.name }}</span>
            <button v-if="item.quantity > 1" class="text-link" type="button" :disabled="busy"
              :aria-label="'Reduce quantity for ' + item.name" @click="decrease(item)">−1</button>
          </li></ul>
          <p v-if="selectedZone" class="total"><span>Estimated delivery charge</span><strong>{{ orderMoney(selectedZone.fee_minor) }}</strong></p>
        </template>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.checkout-nav [aria-pressed="true"]{font-weight:800;text-decoration:underline;text-underline-offset:.25em}
label.checkout-default-toggle{display:flex;align-items:center;gap:8px}
.checkout-default-toggle input{width:auto;flex:none;padding:0}
</style>
