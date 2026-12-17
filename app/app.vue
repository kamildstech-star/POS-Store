<script setup lang="ts">
import { catalogLocation } from '#shared/catalog-navigation.mjs'
const market = provideMarket()
provideWishlist(market)
const { data, count, announcement, customerState } = market
const route = useRoute()
const router = useRouter()
const { data: branding } = useFetch('/api/branding', { key: 'storefront-branding', lazy: true })
const storeName = useStorefrontName()
const logoKey = computed(() => branding.value?.logo_key)
const failedLogo = ref<string>()
const logoUrl = computed(() => logoKey.value && logoKey.value !== failedLogo.value ? '/api/branding/logo/' + logoKey.value : null)
useHead(() => ({ titleTemplate: title => title ? title + ' | ' + storeName.value : storeName.value }))
useSeoMeta({
  description: () => 'Shop groceries and everyday essentials from ' + storeName.value + '.'
})

const { search } = useCatalogNavigation()
const searchInput = ref(search.value)
watch(() => route.fullPath, () => { searchInput.value = search.value })

async function showSearch() {
  const target = catalogLocation({ q: searchInput.value })
  searchInput.value = target.query.q || ''
  const failure = await router.push(target)
  // Let Nuxt handle scrolling on new routes; a repeat search should also return to results.
  if (failure && router.currentRoute.value.fullPath === router.resolve(target).fullPath) {
    document.getElementById('catalog')?.scrollIntoView({ block: 'start' })
  }
}
</script>

<template>
  <NuxtRouteAnnouncer />
  <div class="cod"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h13v12H2zM15 9h4l3 4v4h-7M6 17v.5a2 2 0 1 0 4 0V17m7 0v.5a2 2 0 1 0 4 0V17"/></svg> Cash on Delivery <span v-if="data?.demo">· Demo catalog</span></div>
  <header class="top shell">
    <NuxtLink class="brand" to="/" :aria-label="storeName + ' home'">
      <img v-if="logoUrl" :src="logoUrl" alt="" class="storefront-logo" width="40" height="40" @error="failedLogo = logoKey || undefined">
      <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4h3l3 11h11l3-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M12 9c0-5 3-7 8-7-1 4-3 6-8 7Z"/></svg><span>{{ storeName }}</span>
    </NuxtLink>
    <nav class="primary-nav" aria-label="Store navigation"><NuxtLink to="/">Home</NuxtLink><NuxtLink to="/?all=1#catalog">Products</NuxtLink><NuxtLink to="/#about-store">About</NuxtLink><NuxtLink to="/delivery">Delivery</NuxtLink></nav>
    <form class="search" role="search" @submit.prevent="showSearch">
      <label class="sr" for="grocery-search">Search groceries</label>
      <input id="grocery-search" v-model="searchInput" type="search" placeholder="Search groceries" maxlength="100" enterkeyhint="search">
      <button class="search-submit" type="submit" aria-label="Search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg></button>
    </form>
    <nav class="account" aria-label="Shop shortcuts">
      <NuxtLink class="quiet header-orders" to="/my-orders" aria-label="My Orders" title="My Orders">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3h3v15H4V6h3zM8 11h8m-8 5h8M7 6h10"/></svg><span>My Orders</span>
      </NuxtLink>
      <span v-if="customerState === 'loading'" class="account-loading" role="status"><span class="sr">Checking sign-in</span></span>
      <NuxtLink v-else-if="customerState === 'authenticated'" class="quiet account-icon" to="/account" aria-label="Account" title="Account"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2z"/></svg></NuxtLink>
      <NuxtLink v-else class="primary sign-in-link" to="/sign-in">Sign In</NuxtLink>
      <NuxtLink class="quiet cart-link" to="/cart" title="Cart" :aria-label="'Cart, ' + count + (count === 1 ? ' item' : ' items')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 3h3l3 12h12l2-8H6"/><circle cx="9" cy="19" r="1"/><circle cx="18" cy="19" r="1"/></svg><span v-if="count > 0" class="cart-count" aria-hidden="true">{{ count > 99 ? '99+' : count }}</span></NuxtLink>
    </nav>
  </header>
  <NuxtPage />
  <footer class="store-footer">
    <div class="shell footer-main">
      <section class="footer-intro">
        <NuxtLink class="footer-brand" to="/">
          <img v-if="logoUrl" :src="logoUrl" alt="" class="storefront-logo" width="40" height="40" @error="failedLogo = logoKey || undefined">
      <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4h3l3 11h11l3-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M12 9c0-5 3-7 8-7-1 4-3 6-8 7Z"/></svg><span>{{ storeName }}</span>
        </NuxtLink>
        <p>Groceries, household essentials and stationery. Shop online in Faisalabad and pay cash on delivery.</p>
      </section>
      <nav aria-label="Explore the store"><h2>Explore</h2><NuxtLink to="/">Home</NuxtLink><NuxtLink to="/#departments">Shop by department</NuxtLink><NuxtLink to="/?all=1#catalog">All products</NuxtLink><NuxtLink to="/#about-store">About {{ storeName }}</NuxtLink></nav>
      <nav aria-label="Customer help"><h2>Customer help</h2><NuxtLink to="/delivery">Delivery &amp; Help</NuxtLink><NuxtLink to="/my-orders">My Orders</NuxtLink><NuxtLink to="/cart">View cart</NuxtLink><p>Faisalabad, Pakistan</p></nav>
      <section class="footer-invite"><h2>Ready to shop?</h2><p>Check delivery fees, browse today’s catalogue, and build your cart.</p><NuxtLink class="gold" to="/?all=1#catalog">Shop groceries</NuxtLink></section>
    </div>
    <div class="footer-bottom"><div class="shell"><span>© {{ new Date().getFullYear() }} {{ storeName }}</span><span>Cash on Delivery · PKR</span></div></div>
  </footer>
  <p class="sr" role="status">{{ announcement }}</p>
</template>

<style src="./market.css"></style>
