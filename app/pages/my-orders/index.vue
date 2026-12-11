<script setup lang="ts">
useSeoMeta({ title: 'My Orders', robots: 'noindex' })
</script>
<template>
  <main class="shell market-page">
    <NuxtLink class="text-link market-back" to="/account">← Your account</NuxtLink>
    <header class="market-title"><p class="eyebrow">YOUR GROCERIES</p><h1>My Orders</h1><p class="muted">Review your Cash on Delivery orders and see their current status.</p></header>
    <CustomerGate><CustomerOrderList /></CustomerGate>
  </main>
</template>
