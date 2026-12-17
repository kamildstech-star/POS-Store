<script setup lang="ts">
import { checkoutAttempt, restoreCheckoutAttempt, validOrderReference } from '#shared/customer-flow.mjs'
import type { DeliveryAddress, Attempt, Customer, Order, Quote } from '~/composables/useMarket'
const { customer, customerRequest, setCustomer, items, cartReady, error: catalogError, refresh, removeItem, onOrdered, acceptingOrders, fixedZone, deliveryError, deliveryLoading, refreshDelivery } = useMarket()
const router = useRouter()
const addressSection = ref<HTMLElement>()
function editAddress() {
  quote.value = undefined
  addressSection.value?.querySelector('input')?.focus()
}
function maskedPhone(phone: string) {
  return '•••• ' + phone.replace(/\D/g, '').slice(-4)
}
const quote = shallowRef<Quote>()
const attempt = shallowRef<Attempt>()
const ready = ref(false)
const busy = ref(false)
const placing = ref(false)
const message = ref('')
let storageKey = ''
function loadAttempt() {
  const id = customer.value?.id
  storageKey = id ? 'market-select-cod-' + id : ''
  attempt.value = undefined
  quote.value = undefined
  if (storageKey) try { attempt.value = restoreCheckoutAttempt(localStorage.getItem(storageKey)) } catch {}
  ready.value = true
}
onMounted(() => { void refreshDelivery(); loadAttempt(); watch(() => customer.value?.id, loadAttempt) })
watch(items, () => { if (!attempt.value) quote.value = undefined })
watch(() => fixedZone.value?.id, () => { if (!attempt.value) quote.value = undefined })
onBeforeRouteLeave(() => !placing.value)

function saveAttempt(key: string, value?: Attempt) {
  if (key === storageKey) attempt.value = value
  if (!key) return
  // Opaque attempt identifiers only. Never persist addresses or credentials.
  try { if (value) localStorage.setItem(key, JSON.stringify(value)); else localStorage.removeItem(key) } catch {}
}
async function review(address: DeliveryAddress) {
  if (busy.value || !acceptingOrders.value || !cartReady.value || !items.value.length || !customer.value || attempt.value) return
  const id = customer.value.id
  busy.value = true
  message.value = ''
  quote.value = undefined
  try {
    const saved = await customerRequest<{ customer: Customer; address_revision: string }>('address', { method: 'PUT', body: address })
    if (customer.value?.id !== id) return
    setCustomer(saved.customer)
    const reviewed = await customerRequest<Quote>('quote', { method: 'POST', body: { address_revision: saved.address_revision, items: items.value.map(({name, ...item}) => item) } })
    if (customer.value?.id === id) quote.value = reviewed
  } catch (error) { message.value = customerError(error); void refreshDelivery() }
  finally { busy.value = false }
}
async function place() {
  if (busy.value || !customer.value) return
  const key = storageKey
  const id = customer.value.id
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
    const data = await customerRequest<{ order: Order }>('orders', { method: 'POST', body: current })
    if (!validOrderReference(data.order?.reference)) throw Error('Invalid order reference')
    if (customer.value?.id !== id) return
    saveAttempt(key)
    quote.value = undefined
    onOrdered(data.order)
    placing.value = false
    await router.replace('/my-orders/' + data.order.reference)
  } catch (error) {
    if (customerStatus(error) === 409) { saveAttempt(key); quote.value = undefined; void refreshDelivery() }
    message.value = customerError(error, 'Order placement could not be confirmed. Check or retry the original attempt.')
  } finally { placing.value = false; busy.value = false }
}
</script>
<template>
  <div class="checkout-panel" :aria-busy="busy">
    <p v-if="message" class="notice" role="alert">{{ message }}</p>
    <p v-if="!ready" class="market-panel" role="status">Checking your checkout…</p>
    <div v-else-if="attempt" class="market-panel gate-panel">
      <h2>Check your order</h2><p>There is an unfinished checkout attempt on this browser. Check or retry it without creating another order.</p>
      <button class="primary" type="button" :disabled="busy" @click="place">Check or retry original order</button>
    </div>
    <div v-else-if="catalogError" class="market-panel gate-panel"><p role="alert">Could not check your cart against the catalog.</p><button class="primary" type="button" @click="() => refresh()">Try again</button></div>
    <p v-else-if="!cartReady" class="market-panel" role="status">Loading your cart…</p>
    <div v-else-if="!items.length" class="market-panel gate-panel"><h2>Your cart is empty</h2><NuxtLink class="primary" to="/?all=1#catalog">Shop groceries</NuxtLink></div>
    <div v-else-if="!acceptingOrders" class="market-panel gate-panel">
      <h2>{{ deliveryError ? 'Could not check delivery' : deliveryLoading ? 'Checking Faisalabad delivery' : fixedZone ? 'New orders are paused' : 'Faisalabad delivery is unavailable' }}</h2>
      <p>Your cart is saved. You can still see your existing orders.</p>
      <div class="market-actions"><NuxtLink class="primary" to="/my-orders">My Orders</NuxtLink>
        <button class="text-link" type="button" :disabled="deliveryLoading" @click="refreshDelivery">Check availability</button></div>
    </div>
    <div v-else class="market-columns checkout-columns">
      <section ref="addressSection" class="market-panel address-card"><h2>Delivery address</h2>
        <DeliveryAddressForm fixed-city :busy="busy" submit-label="Review COD total" @save="review" @edit="quote = undefined" />
      </section>
      <aside class="market-panel market-summary checkout-review" aria-label="Review your order">
        <h2>Order review</h2>
        <template v-if="quote">
          <ul v-if="quote.issues.length" class="cart-list">
            <li v-for="issue in quote.issues" :key="issue.product_id">
              <span>{{ issue.name || items.find(item => item.product_id === issue.product_id)?.name }}: {{ issue.reason === 'insufficient_stock' ? 'not enough stock for this quantity' : 'no longer sold online' }}</span>
              <button class="text-link" type="button" :disabled="busy" @click="removeItem(issue.product_id)">Remove</button>
            </li>
          </ul>
          <p v-for="change in quote.changes" :key="change.name" class="notice">{{ change.name }} price changed from {{ orderMoney(change.old_minor) }} to {{ orderMoney(change.new_minor) }}.</p>
          <ul class="cart-list"><li v-for="line in quote.lines" :key="line.product_id">{{ line.quantity }} × {{ line.name }} <strong>{{ orderMoney(line.line_total_minor) }}</strong></li></ul>
          <section class="quoted-address" aria-label="Confirmed delivery destination">
            <h3>Deliver to</h3>
            <strong>{{ quote.address.recipient }}</strong>
            <p>{{ quote.address.address_line }}<br>{{ quote.address.city }}</p>
            <p>Phone {{ maskedPhone(quote.address.phone) }}<template v-if="quote.address.delivery_estimate"> · {{ quote.address.delivery_estimate }}</template></p>
            <button class="text-link" type="button" :disabled="busy" @click="editAddress">Edit address</button>
          </section>
          <p class="total"><span>Delivery fee</span><span>{{ orderMoney(quote.delivery_fee_minor) }}</span></p>
          <p class="total"><span>{{ quote.ready ? 'Total due on delivery' : 'Estimated total for available items' }}</span><strong>{{ orderMoney(quote.total_minor) }}</strong></p>
          <button v-if="quote.ready" class="primary" type="button" :disabled="busy" @click="place">Confirm Cash on Delivery order</button>
          <p v-else class="muted">Remove the affected items or edit your cart, then review again.</p>
        </template>
        <template v-else>
          <p class="muted">Review your delivery address to check the latest prices, stock and delivery fee before placing the order.</p>
          <ul class="cart-list"><li v-for="item in items" :key="item.product_id"><span>{{ item.quantity }} × {{ item.name }}</span></li></ul>
        </template>
      </aside>
    </div>
  </div>
</template>
