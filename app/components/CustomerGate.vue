<script setup lang="ts">
import { customerDestination } from '#shared/customer-flow.mjs'
const { customerState, checkSession } = useMarket()
const route = useRoute()
const nextPage = computed(() => customerDestination(route.path))
</script>
<template>
  <slot v-if="customerState === 'authenticated'" />
  <div v-else class="market-panel gate-panel">
    <p v-if="customerState === 'loading'" role="status">Checking your account…</p>
    <template v-else-if="customerState === 'unavailable'">
      <p role="alert">The account service is temporarily unavailable.</p><button class="primary" type="button" @click="checkSession">Try again</button>
    </template>
    <template v-else-if="customerState === 'disabled'">
      <h2>Accounts are not enabled here</h2><p>You can still browse the shop and add products to your cart.</p>
      <NuxtLink class="primary" to="/">Browse groceries</NuxtLink>
    </template>
    <template v-else>
      <h2>Sign in to continue</h2><p>Your cart stays saved while you sign in.</p>
      <div class="market-actions"><NuxtLink class="primary" :to="{ path: '/sign-in', query: { next: nextPage } }">Sign In</NuxtLink>
        <NuxtLink class="text-link" :to="{ path: '/sign-up', query: { next: nextPage } }">Create an account</NuxtLink></div>
    </template>
  </div>
</template>
