<script setup lang="ts">
useSeoMeta({ title: 'Checkout', robots: 'noindex' })
</script>
<template>
  <main class="shell market-page">
    <NuxtLink class="text-link market-back" to="/cart">← Back to cart</NuxtLink>
    <header class="market-title"><p class="eyebrow">DELIVERY DETAILS</p><h1>Checkout</h1><p class="muted">Choose your delivery city and area. Cash on Delivery only.</p></header>
    <CustomerGate><StoreCheckout /></CustomerGate>
  </main>
</template>
