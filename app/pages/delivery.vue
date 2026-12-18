<script setup lang="ts">
useHead({ title: 'Delivery & Help' })
const { data, error: catalogError, deliveryZones, deliveryLoading, deliveryError, acceptingOrders, refreshDelivery } = useMarket()
const loaded = ref(false)
const zoneId = ref<number | ''>('')
const zone = computed(() => deliveryZones.value.find(candidate => candidate.id === zoneId.value))
async function check() { await refreshDelivery(); loaded.value = true }
onMounted(check)
</script>
<template>
  <main class="shell market-page">
    <header class="market-title"><h1>Delivery &amp; Help</h1><p>Check your area and delivery charge before creating an account.</p></header>
    <section class="market-panel">
      <h2>Delivery coverage</h2>
      <p v-if="catalogError || deliveryError" role="alert">Delivery information could not be verified. Try again shortly.</p>
      <p v-else-if="data?.demo">This is a demo catalog. Live delivery fees are not shown.</p>
      <p v-else-if="deliveryLoading || !loaded || !data" role="status">Checking delivery availability…</p>
      <template v-else-if="deliveryZones.length">
        <p v-if="!acceptingOrders" class="notice">New COD orders are paused.</p>
        <div class="checkout-form"><div class="market-fieldset"><DeliveryZonePicker v-model="zoneId" /></div></div>
        <p v-if="zone" class="total"><span>Delivery fee<template v-if="zone.estimate"> · {{ zone.estimate }}</template></span><strong>{{ orderMoney(zone.fee_minor) }}</strong></p>
        <p v-else class="muted">Choose a city and area to see the fee.</p>
      </template>
      <p v-else>No delivery areas are available right now.</p>
      <button v-if="!data?.demo" class="text-link" type="button" :disabled="deliveryLoading" @click="check">Refresh availability</button>
    </section>
    <section class="market-panel">
      <h2>How ordering works</h2>
      <p>Choose a delivery city and area, then enter your complete street address. Review your address, final delivery charge and total before confirming your Cash on Delivery order.</p>
      <NuxtLink class="text-link" to="/my-orders">Check an existing order</NuxtLink>
    </section>
  </main>
</template>
