<script setup lang="ts">
import { validOrderReference } from '#shared/customer-flow.mjs'
import type { Order } from '~/composables/useMarket'
const { customerRequest } = useMarket()
const route = useRoute()
const router = useRouter()
const page = computed(() => {
  const value = Number(route.query.page)
  return Number.isInteger(value) && value >= 1 && value <= 1000 ? value : 1
})
const orders = ref<Order[]>([])
const more = ref(false)
const busy = ref(true)
const message = ref('')
let sequence = 0
async function load() {
  const seq = ++sequence
  busy.value = true
  message.value = ''
  try {
    const result = await customerRequest<{ orders: Order[]; has_more: boolean }>('orders', { query: { page: page.value } })
    if (seq !== sequence) return
    orders.value = result.orders.filter(row => validOrderReference(row.reference))
    more.value = result.has_more
  } catch (error) {
    if (seq === sequence) { orders.value = []; more.value = false; message.value = customerError(error, 'Could not load your orders.') }
  } finally { if (seq === sequence) busy.value = false }
}
onMounted(load)
watch(page, load)
onBeforeUnmount(() => { sequence++ })
function go(target: number) { void router.push({ path: '/my-orders', query: target > 1 ? {page: target} : {} }) }
</script>
<template>
  <section class="market-panel orders-list-panel" aria-label="Order history" :aria-busy="busy">
    <header class="orders-toolbar"><h2>Order history</h2><button class="text-link" type="button" :disabled="busy" @click="load">Refresh</button></header>
    <p v-if="busy" role="status">Loading your orders…</p>
    <p v-else-if="message" class="notice" role="alert">{{ message }}</p>
    <template v-else>
      <div v-if="!orders.length" class="gate-panel"><p>No orders on this page.</p><NuxtLink v-if="page===1" class="primary" to="/?all=1#catalog">Shop groceries</NuxtLink></div>
      <ul v-else class="market-orders">
        <li v-for="order in orders" :key="order.reference">
          <div class="order-reference"><b>{{ 'Order #' + order.reference.slice(0, 8).toUpperCase() }}</b><p class="muted">{{ orderDate(order.created_at) }}</p></div>
          <span class="market-tag" :data-status="order.status">{{ orderStatusLabel(order.status) }}</span>
          <strong>{{ orderMoney(order.total_minor) }}</strong>
          <NuxtLink class="text-link" :to="'/my-orders/' + order.reference" :aria-label="'View order ' + order.reference">View order →</NuxtLink>
        </li>
      </ul>
      <nav v-if="page > 1 || more" class="market-actions" aria-label="Order pages">
        <button class="text-link" type="button" :disabled="page <= 1" @click="go(page-1)">Previous</button>
        <span class="muted">Page {{ page }}</span>
        <button class="text-link" type="button" :disabled="!more" @click="go(page+1)">Next</button>
      </nav>
    </template>
  </section>
</template>
