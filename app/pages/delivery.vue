<script setup lang="ts">
useHead({ title: 'Delivery & Help' })
const { data, error: catalogError, fixedZone, deliveryLoading, deliveryError, acceptingOrders, refreshDelivery } = useMarket()
const loaded = ref(false)
async function check() { await refreshDelivery(); loaded.value = true }
onMounted(check)
</script>
<template>
  <main class="shell market-page">
    <header class="market-title"><h1>Delivery &amp; Help</h1><p>See the Faisalabad delivery fee before creating an account.</p></header>
    <section class="market-panel">
      <h2>Faisalabad delivery</h2>
      <p v-if="catalogError || deliveryError" role="alert">Delivery information could not be verified. Try again shortly.</p>
      <p v-else-if="data?.demo">This is a demo catalog. Live delivery fees are not shown.</p>
      <p v-else-if="deliveryLoading || !loaded || !data" role="status">Checking delivery availability…</p>
      <template v-else-if="fixedZone">
        <p v-if="!acceptingOrders" class="notice">New COD orders are paused.</p>
        <p class="total"><span>Delivery fee<template v-if="fixedZone.estimate"> · {{ fixedZone.estimate }}</template></span><strong>{{ orderMoney(fixedZone.fee_minor) }}</strong></p>
      </template>
      <p v-else>Faisalabad delivery is not available right now.</p>
      <button v-if="!data?.demo" class="text-link" type="button" :disabled="deliveryLoading" @click="check">Refresh availability</button>
    </section>
    <section class="market-panel">
      <h2>How ordering works</h2>
      <p>Enter your complete Faisalabad street address, including your neighborhood. Review your exact address, final fee and total before confirming your Cash on Delivery order.</p>
      <NuxtLink class="text-link" to="/my-orders">Check an existing order</NuxtLink>
    </section>
  </main>
</template>
