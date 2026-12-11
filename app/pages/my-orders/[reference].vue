<script setup lang="ts">
const route = useRoute()
const reference = computed(() => typeof route.params.reference === 'string' ? route.params.reference : '')
useSeoMeta({ title: 'Order Details', robots: 'noindex' })
</script>
<template>
  <main class="shell market-page">
    <NuxtLink class="text-link market-back" to="/my-orders">← My Orders</NuxtLink>
    <header class="market-title"><p class="eyebrow">CASH ON DELIVERY</p><h1>Order details</h1></header>
    <CustomerGate><CustomerOrderDetail :reference="reference" /></CustomerGate>
  </main>
</template>
