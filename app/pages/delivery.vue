<script setup lang="ts">
useHead({ title: 'Delivery & Help' })
const { data, error: catalogError, deliveryZones, deliveryLoading, deliveryError, acceptingOrders, refreshDelivery } = useMarket()
const query = ref('')
const loaded = ref(false)
const filtered = computed(() => deliveryZones.value.filter(zone => (zone.area + ', ' + zone.city).toLowerCase().includes(query.value.trim().toLowerCase())))
async function check() { await refreshDelivery(); loaded.value = true }
onMounted(check)
</script>
<template>
  <main class="shell market-page">
    <header class="market-title"><h1>Delivery &amp; Help</h1><p>Check your area and delivery fee before creating an account.</p></header>
    <section class="market-panel">
      <h2>Delivery coverage</h2>
      <p v-if="catalogError || deliveryError" role="alert">Delivery information could not be verified. Try again shortly.</p>
      <p v-else-if="data?.demo">This is a demo catalog. Live delivery areas and prices are not shown.</p>
      <p v-else-if="deliveryLoading || !loaded || !data" role="status">Checking delivery areas…</p>
      <template v-else-if="deliveryZones.length">
        <p v-if="!acceptingOrders" class="notice">New COD orders are paused. These areas are listed for reference.</p>
        <form class="checkout-form" @submit.prevent>
          <label>Find your area<input v-model="query" type="search" maxlength="100" placeholder="City or neighborhood"></label>
        </form>
        <p v-if="!filtered.length" role="status">No listed areas match your search.</p>
        <ul v-else class="delivery-list">
          <li v-for="zone in filtered" :key="zone.id"><span>{{ zone.area }}, {{ zone.city }}<small v-if="zone.estimate">{{ zone.estimate }}</small></span><strong>{{ orderMoney(zone.fee_minor) }}</strong></li>
        </ul>
      </template>
      <p v-else>No delivery areas are available right now.</p>
      <button v-if="!data?.demo" class="text-link" type="button" :disabled="deliveryLoading" @click="check">Refresh availability</button>
    </section>
    <section class="market-panel">
      <h2>How ordering works</h2>
      <p>We accept Cash on Delivery only. Review your exact address, final fee and total before confirming.</p>
      <NuxtLink class="text-link" to="/my-orders">Check an existing order</NuxtLink>
    </section>
  </main>
</template>
