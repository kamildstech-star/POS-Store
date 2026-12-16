<script setup lang="ts">
import { validOrderReference } from '#shared/customer-flow.mjs'
import type { Order } from '~/composables/useMarket'
const props = defineProps<{ reference: string }>()
const { customerRequest } = useMarket()
const order = shallowRef<Order>()
const busy = ref(true)
const message = ref('')
let sequence = 0
async function load() {
  const seq = ++sequence
  order.value = undefined
  busy.value = true
  message.value = ''
  try {
    if (!validOrderReference(props.reference)) { message.value = 'This order could not be found.'; return }
    const result = await customerRequest<{ order: Order }>('orders/' + props.reference)
    if (seq === sequence) order.value = result.order
  } catch (error) {
    if (seq === sequence) message.value = customerStatus(error) === 404 ? 'This order could not be found.' : customerError(error)
  } finally { if (seq === sequence) busy.value = false }
}
onMounted(load)
watch(() => props.reference, load)
onBeforeUnmount(() => { sequence++ })
</script>
<template>
  <section class="market-panel order-detail-panel" :aria-busy="busy">
    <p v-if="busy" role="status">Loading your order…</p>
    <div v-else-if="message" class="gate-panel"><p class="notice" role="alert">{{ message }}</p><button class="text-link" type="button" @click="load">Try again</button></div>
    <template v-else-if="order">
      <div class="orders-toolbar"><span class="market-tag" :data-status="order.status">{{ orderStatusLabel(order.status) }}</span><button class="text-link" type="button" @click="load">Refresh status</button></div>
      <p class="checkout-ref">Reference: <strong>{{ order.reference }}</strong></p><p class="muted">{{ orderDate(order.created_at) }}</p>
      <p v-if="order.status === 'pending'" class="notice">Waiting for confirmation. Unconfirmed reservations expire at {{ orderDate(order.expires_at) }}.</p>
      <section v-if="order.shipment" class="quoted-address" aria-label="Shipment details">
        <h3>Shipment details</h3>
        <p>Handed over: {{ orderDate(order.shipment.handed_over_at) }}</p>
        <label v-if="order.shipment.tracking_reference">Tracking code
          <input class="tracking-code" readonly :value="order.shipment.tracking_reference" @focus="($event.target as HTMLInputElement).select()">
        </label>
      </section>
      <p v-if="order.refunded_minor" class="notice">Refund recorded: {{ orderMoney(order.refunded_minor) }}</p>
      <ul class="cart-list"><li v-for="line in order.lines" :key="line.product_id"><span>{{ line.quantity }} × {{ line.name }}</span><strong>{{ orderMoney(line.line_total_minor) }}</strong></li></ul>
      <p class="total"><span>Delivery fee</span><span>{{ orderMoney(order.delivery_fee_minor) }}</span></p>
      <p class="total"><span>{{ closedOrder(order.status) ? 'Original order total' : 'Cash on delivery total' }}</span><strong>{{ orderMoney(order.total_minor) }}</strong></p>
      <p class="muted">Delivery area: {{ [order.address.area, order.address.city].filter(Boolean).join(', ') }}<template v-if="order.address.delivery_estimate"> · {{ order.address.delivery_estimate }}</template></p>
    </template>
  </section>
</template>
