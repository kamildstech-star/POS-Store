<script setup lang="ts">
import { formatPrice } from '#shared/catalog.mjs'

type Address = { recipient: string; phone: string; address_line: string; city: string }
type Customer = { id: number; name: string; email: string; address: Address | null }
type Item = { product_id: number; quantity: number; expected_price_minor: number | null; name: string }
type Line = { product_id: number; name: string; quantity: number; unit_price_minor: number; line_total_minor: number }
type Bill = { lines: Line[]; subtotal_minor: number; delivery_fee_minor: number; total_minor: number; address: Address }
type Quote = Bill & { ready: boolean; quote_token: string | null; issues: { product_id: number; name?: string; reason: string }[]; changes: { name: string; old_minor: number; new_minor: number }[] }
type Order = Bill & { reference: string; status: string; created_at: string; expires_at: string }
type Attempt = { attempt_id: string; quote_token: string }

const props = defineProps<{ checkout: boolean; items: Item[] }>()
const emit = defineEmits<{ back: []; ordered: [Order]; remove: [number] }>()
const customer = ref<Customer | null>(null)
const city = ref('')
const registration = ref(false)
const auth = reactive({ name: '', email: '', password: '' })
const address = reactive<Address>({ recipient: '', phone: '', address_line: '', city: '' })
const quote = ref<Quote>()
const orders = ref<Order[]>([])
const order = ref<Order>()
const attempt = ref<Attempt>()
const tab = ref<'address' | 'orders'>('address')
const page = ref(1)
const more = ref(false)
const busy = ref(false)
const loaded = ref(false)
const message = ref('')
let storageKey = ''
const money = (n: number) => 'Rs. ' + formatPrice(n)
const orderStatus: Record<string, string> = {
  pending: 'Awaiting confirmation', confirmed: 'Confirmed', packed: 'Packed', dispatched: 'Dispatched',
  delivered: 'Delivered', failed_delivery: 'Delivery unsuccessful', returned: 'Returned to store', cancelled: 'Cancelled', expired: 'Expired',
}
const statusLabel = (status: string) => orderStatus[status] ?? 'Status unavailable'
const orderIsClosed = (status: string) => ['expired','cancelled','failed_delivery','returned'].includes(status)

const pkDate = (value: string) => new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Karachi' }).format(new Date(value))
const nameFor = (id: number) => props.items.find(i => i.product_id === id)?.name ?? 'Product #' + id

function setCustomer(value: Customer | null) {
  customer.value = value
  quote.value = undefined
  order.value = undefined
  attempt.value = undefined
  orders.value = []
  storageKey = value ? 'market-select-cod-' + value.id : ''
  if (!value) return
  Object.assign(address, value.address ?? { recipient: value.name, phone: '', address_line: '', city: city.value })
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (saved && typeof saved.attempt_id === 'string' && /^[a-f0-9-]{36}$/.test(saved.attempt_id) && typeof saved.quote_token === 'string' && saved.quote_token.length <= 24000) attempt.value = saved
  } catch {}
}
function saveAttempt(value?: Attempt) {
  attempt.value = value
  if (!storageKey) return
  try { if (value) localStorage.setItem(storageKey, JSON.stringify(value)); else localStorage.removeItem(storageKey) } catch {}
}
async function call(work: () => Promise<void>, placement = false) {
  if (busy.value) return
  busy.value = true
  message.value = ''
  try { await work() }
  catch (err: any) {
    const status = err?.response?.status
    if (status === 401) setCustomer(null)
    if (placement && status === 409) { saveAttempt(); quote.value = undefined }
    const first = Object.values(err?.data?.errors ?? {}).flat()[0]
    message.value = typeof first === 'string' ? first : err?.data?.message ?? 'Could not complete that request. Try again.'
  } finally { busy.value = false }
}
async function session() {
  await call(async () => {
    const data = await $fetch<{ customer: Customer | null; delivery_city: string }>('/api/customer/session')
    city.value = data.delivery_city
    setCustomer(data.customer)
    loaded.value = true
  })
}
onMounted(session)
async function signIn() {
  const route = registration.value ? 'register' : 'login'
  await call(async () => {
    const data = await $fetch<{ customer: Customer }>('/api/customer/' + route, { method: 'POST', body: auth })
    setCustomer(data.customer)
  })
  auth.password = ''
}
async function logout() {
  await call(async () => {
    await $fetch('/api/customer/logout', { method: 'POST', body: {} })
    setCustomer(null)
  })
}
async function review() {
  await call(async () => {
    quote.value = undefined
    const saved = await $fetch<{ customer: Customer }>('/api/customer/address', { method: 'PUT', body: address })
    customer.value = saved.customer
    if (props.checkout) {
      quote.value = await $fetch<Quote>('/api/customer/quote', { method: 'POST',
        body: { items: props.items.map(({ name, ...item }) => item) } })
    } else message.value = 'Delivery address saved.'
  })
}
async function place() {
  if (!customer.value) return
  const current = attempt.value ?? (quote.value?.quote_token ? { attempt_id: crypto.randomUUID(), quote_token: quote.value.quote_token } : undefined)
  if (!current) return
  // Save only opaque checkout identifiers, not addresses, contacts or account secrets.
  saveAttempt(current)
  await call(async () => {
    const data = await $fetch<{ order: Order }>('/api/customer/orders', { method: 'POST', body: current })
    saveAttempt()
    quote.value = undefined
    order.value = data.order
    emit('ordered', data.order)
  }, true)
}
async function history(next = 1) {
  tab.value = 'orders'
  order.value = undefined
  await call(async () => {
    const result = await $fetch<{ orders: Order[]; has_more: boolean }>('/api/customer/orders', { query: { page: next } })
    orders.value = result.orders
    page.value = next
    more.value = result.has_more
  })
}
watch(() => props.items, () => { if (!attempt.value) quote.value = undefined })
</script>

<template>
  <section class="checkout-panel" :aria-busy="busy">
    <p v-if="message" class="notice" role="status">{{ message }}</p>
    <template v-if="!loaded">
      <p v-if="busy">Checking your account…</p>
      <button v-else type="button" class="primary" @click="session">Retry account connection</button>
    </template>
    <template v-else-if="!customer">
      <p v-if="checkout">Sign in to continue. Your cart will stay here.</p>
      <form class="checkout-form" @submit.prevent="signIn">
        <label v-if="registration">Name<input v-model.trim="auth.name" autocomplete="name" maxlength="120" required></label>
        <label>Email<input v-model.trim="auth.email" type="email" autocomplete="username" maxlength="254" required></label>
        <label>Password<input v-model="auth.password" type="password" :autocomplete="registration ? 'new-password' : 'current-password'" :minlength="registration ? 12 : 1" maxlength="72" required></label>
        <button class="primary" :disabled="busy">{{ registration ? 'Create account' : 'Sign in' }}</button>
      </form>
      <button class="quiet" type="button" :disabled="busy" @click="registration = !registration; message = ''; auth.password = ''">{{ registration ? 'Already have an account? Sign in' : 'Create a customer account' }}</button>
    </template>
    <template v-else>
      <div class="checkout-nav">
        <span>Hi, {{ customer.name }}</span>
        <button v-if="!checkout" class="quiet" type="button" :disabled="busy" @click="tab = 'address'; order = undefined">Address</button>
        <button class="quiet" type="button" :disabled="busy" @click="history()">My Orders</button>
        <button class="quiet" type="button" :disabled="busy" @click="logout">Sign out</button>
      </div>
      <div v-if="attempt" class="notice">
        <p>There is an unfinished checkout attempt on this browser. Check or retry it without creating another order.</p>
        <button type="button" class="primary" :disabled="busy" @click="place">Check or retry original order</button>
      </div>
      <template v-if="order">
        <h3>{{ 'Order · ' + statusLabel(order.status) }}</h3>
        <p class="checkout-ref">Reference: <strong>{{ order.reference }}</strong></p>
        <p>Status: {{ statusLabel(order.status) }} · {{ pkDate(order.created_at) }} PKT</p>
        <ul class="cart-list"><li v-for="line in order.lines" :key="line.product_id">{{ line.quantity }} × {{ line.name }} <strong>{{ money(line.line_total_minor) }}</strong></li></ul>
        <p v-if="order.status === 'pending'">Awaiting confirmation. Unconfirmed reservations expire at {{ pkDate(order.expires_at) }} PKT.</p>
        <p class="total"><span>{{ orderIsClosed(order.status) ? 'Original order total' : 'Cash on delivery total' }}</span><strong>{{ money(order.total_minor) }}</strong></p>
        <p>Delivery fee {{ money(order.delivery_fee_minor) }} · {{ order.address.city }}</p>
      </template>
      <template v-else-if="tab === 'orders'">
        <h3>My Orders</h3>
        <p v-if="!orders.length && !busy">No orders on this page.</p>
        <ul class="cart-list"><li v-for="row in orders" :key="row.reference">
          <button class="quiet checkout-ref" type="button" @click="order = row">{{ row.reference }}</button>
          <span>{{ statusLabel(row.status) }} · {{ money(row.total_minor) }}</span>
        </li></ul>
        <div class="checkout-nav">
          <button v-if="page > 1" type="button" class="quiet" :disabled="busy" @click="history(page - 1)">Previous</button>
          <button v-if="more" type="button" class="quiet" :disabled="busy" @click="history(page + 1)">Next</button>
          <button v-if="checkout" type="button" class="quiet" :disabled="busy" @click="tab = 'address'">Back to checkout</button>
        </div>
      </template>
      <template v-else-if="!attempt">
        <h3>Delivery address</h3>
        <form class="checkout-form" @submit.prevent="review" @input="quote = undefined">
          <label>Recipient<input v-model.trim="address.recipient" autocomplete="shipping name" maxlength="120" required></label>
          <label>Phone<input v-model.trim="address.phone" type="tel" autocomplete="shipping tel" maxlength="24" required></label>
          <label>Address<textarea v-model.trim="address.address_line" autocomplete="shipping street-address" maxlength="250" rows="2" required /></label>
          <label>City<select v-model="address.city" required><option :value="city">{{ city }}</option></select></label>
          <button class="primary" :disabled="busy || (checkout && !items.length)">{{ checkout ? 'Review COD total' : 'Save address' }}</button>
        </form>
        <section v-if="checkout && quote" class="checkout-review" aria-label="Review order">
          <h3>Review your Cash on Delivery order</h3>
          <ul v-if="quote.issues.length" class="cart-list">
            <li v-for="issue in quote.issues" :key="issue.product_id">
              <span>{{ issue.name || nameFor(issue.product_id) }}: {{ issue.reason === 'insufficient_stock' ? 'not enough stock for this quantity' : 'no longer sold online' }}</span>
              <button class="quiet" type="button" @click="emit('remove', issue.product_id)">Remove</button>
            </li>
          </ul>
          <p v-for="change in quote.changes" :key="change.name" class="notice">{{ change.name }} price changed from {{ money(change.old_minor) }} to {{ money(change.new_minor) }}.</p>
          <ul class="cart-list"><li v-for="line in quote.lines" :key="line.product_id">{{ line.quantity }} × {{ line.name }} <strong>{{ money(line.line_total_minor) }}</strong></li></ul>
          <p class="total"><span>Delivery fee</span><span>{{ money(quote.delivery_fee_minor) }}</span></p>
          <p class="total"><span>{{ quote.ready ? 'Total due on delivery' : 'Estimated total for available items' }}</span><strong>{{ money(quote.total_minor) }}</strong></p>
          <button v-if="quote.ready" type="button" class="primary" :disabled="busy" @click="place">Confirm Cash on Delivery order</button>
          <p v-else>Remove the affected items or go back to adjust your quantities, then review again.</p>
        </section>
      </template>
    </template>
    <button v-if="checkout" type="button" class="quiet" :disabled="busy" @click="emit('back')">Back to cart</button>
  </section>
</template>
