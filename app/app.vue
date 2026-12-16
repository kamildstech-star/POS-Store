<script setup lang="ts">
const { data, count, search, category, announcement, customerState } = provideMarket()
const route = useRoute()
const router = useRouter()
useHead({ titleTemplate: title => title ? title + ' | Market Select' : 'Market Select | Super Store' })
useSeoMeta({
  description: 'Shop groceries and everyday essentials from Super Store.' })

function readSearch() {
  if (route.path === '/' && typeof route.query.q === 'string') {
    search.value = route.query.q.slice(0, 100)
    category.value = ''
  }
}
readSearch()
watch(() => route.query.q, readSearch)

async function showSearch() {
  category.value = ''
  const query = search.value.trim() ? { q: search.value.trim() } : {}
  if (route.path !== '/') await router.push({ path: '/', query, hash: '#catalog' })
  await nextTick()
  document.getElementById('catalog')?.scrollIntoView({ block: 'start' })
}
</script>

<template>
  <NuxtRouteAnnouncer />
  <div class="cod"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h13v12H2zM15 9h4l3 4v4h-7M6 17v.5a2 2 0 1 0 4 0V17m7 0v.5a2 2 0 1 0 4 0V17"/></svg> Cash on Delivery <span v-if="data?.demo">· Demo catalog</span></div>
  <header class="top shell">
    <NuxtLink class="brand" to="/" aria-label="Super Store home">Super Store</NuxtLink>
    <form class="search" role="search" @submit.prevent="showSearch">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg>
      <label class="sr" for="grocery-search">Search groceries</label>
      <input id="grocery-search" v-model="search" type="search" placeholder="Search groceries" maxlength="100" @input="category = ''">
    </form>
    <nav class="account" aria-label="Shop shortcuts">
      <span v-if="customerState === 'loading'" class="account-loading" role="status"><span class="sr">Checking sign-in</span></span>
      <NuxtLink v-else-if="customerState === 'authenticated'" class="quiet account-icon" to="/account" aria-label="Account" title="Account"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2z"/></svg></NuxtLink>
      <NuxtLink v-else class="primary sign-in-link" to="/sign-in">Sign In</NuxtLink>
      <NuxtLink class="quiet cart-link" to="/cart" :aria-label="'Cart, ' + count + (count === 1 ? ' item' : ' items')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 3h3l3 12h12l2-8H6"/><circle cx="9" cy="19" r="1"/><circle cx="18" cy="19" r="1"/></svg><span>Cart</span><b class="count" aria-hidden="true">{{ count }}</b></NuxtLink>
    </nav>
  </header>
  <NuxtPage />
  <footer class="shell footer"><span>Super Store · Market Select</span><NuxtLink class="text-link" to="/delivery">Delivery &amp; Help</NuxtLink><span>Cash on delivery · PKR</span></footer>
  <p class="sr" role="status">{{ announcement }}</p>
</template>

<style src="./market.css"></style>
