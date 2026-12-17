<script setup lang="ts">
const storeName = useStorefrontName()
import { formatPrice } from '#shared/catalog.mjs'
import { productId } from '#shared/product-links.mjs'
import { productShare } from '#shared/product-share.mjs'

definePageMeta({ key: route => route.path })
const route = useRoute()
const config = useRuntimeConfig()
const id = productId(route.params.id)
const { quantities, cartReady, change, imageAvailable, hideBrokenImage } = useMarket()
const event = useRequestEvent()
// A product link loads only that product, not the browsing page or cart.
const { data, error, status, refresh } = await useFetch<{ products: Product[] }>('/api/catalog', {
  key: 'product-details:' + id, query: { view: 'items', ids: id === null ? '' : String(id) }, immediate: id !== null,
})
const product = computed(() => data.value?.products.find(p => p.id === id))
const unavailable = computed(() => id !== null && Boolean(error.value))
if (event && unavailable.value) setResponseStatus(event, 503)
else if (event && !product.value) setResponseStatus(event, 404)

const share = computed(() => unavailable.value ? undefined : productShare(config.public.storeOrigin, config.app.baseURL, product.value))
useHead(() => ({ link: share.value ? [{ rel: 'canonical', href: share.value.url }] : [] }))
useSeoMeta({
  ogTitle: () => share.value?.title,
  ogDescription: () => share.value?.description,
  ogImage: () => share.value?.image,
  ogImageAlt: () => share.value?.title,
  ogUrl: () => share.value?.url,
  ogType: () => share.value ? 'website' : undefined,
  twitterCard: () => share.value ? 'summary_large_image' : undefined,
  title: () => unavailable.value ? 'Product temporarily unavailable' : product.value?.name || 'Product not found',
  description: () => !unavailable.value && product.value ? product.value.description || `Shop ${product.value.name} at ${storeName.value}.` : undefined,
  robots: () => unavailable.value || !product.value ? 'noindex' : undefined,
})

const remaining = computed(() => product.value ? Math.max(0, 99 - (quantities.value[product.value.id] || 0)) : 0)
const quantity = ref(1)
const lastAdded = ref(0)
const picked = computed(() => Math.min(quantity.value, Math.max(1, remaining.value)))
async function addToCart() {
  const item = product.value
  if (!cartReady.value || unavailable.value || !item?.available || !remaining.value) return
  lastAdded.value = await change(item, picked.value)
  quantity.value = 1
}
</script>

<template>
  <main class="shell market-page">
    <NuxtLink class="text-link market-back" to="/?all=1#catalog">← All products</NuxtLink>
    <section v-if="id !== null && status === 'pending'" class="market-panel gate-panel" aria-busy="true">
      <p role="status">Loading product…</p>
    </section>
    <section v-else-if="unavailable" class="market-panel gate-panel">
      <h1>Product temporarily unavailable</h1>
      <p role="alert">We couldn’t load the latest price and stock. Please try again.</p>
      <button class="primary" type="button" @click="() => refresh()">Try again</button>
    </section>
    <section v-else-if="!product" class="market-panel gate-panel">
      <h1>Product not found</h1>
      <p>This product isn’t listed online. Browse the catalog for other products.</p>
      <NuxtLink class="primary" to="/?all=1#catalog">Browse products</NuxtLink>
    </section>
    <article v-else class="market-panel product-page">
      <div class="product-page-photo">
        <img v-if="imageAvailable(product)" :src="product.image_url || undefined" :alt="product.name" width="640" height="480" @error="hideBrokenImage(product)">
        <span v-else class="placeholder" aria-hidden="true">MS</span>
      </div>
      <div class="product-page-copy">
        <p class="eyebrow">{{ product.category }}</p>
        <div class="wishlist-detail-title"><h1>{{ product.name }}</h1><WishlistButton :product="product" /></div>
        <p v-if="product.unit" class="unit">{{ product.unit }}</p>
        <p v-if="product.description">{{ product.description }}</p>
        <div class="product-page-price">
          <strong>Rs. {{ formatPrice(product.price_minor) }}</strong>
          <span class="availability" :class="{ depleted: !product.available }">{{ product.available ? 'In stock' : 'Out of stock' }}</span>
        </div>
        <div v-if="product.available" class="market-actions">
          <div class="product-stepper" role="group" aria-label="Quantity">
            <button type="button" aria-label="Decrease quantity" :disabled="!cartReady || picked <= 1" @click="quantity = picked - 1">−</button>
            <output aria-label="Selected quantity">{{ picked }}</output>
            <button type="button" aria-label="Increase quantity" :disabled="!cartReady || picked >= remaining" @click="quantity = picked + 1">+</button>
          </div>
          <button class="primary" type="button" :disabled="!cartReady || !remaining" @click="addToCart">{{ remaining ? 'Add to cart' : 'Cart limit reached' }}</button>
        </div>
        <p v-if="lastAdded && quantities[product.id]" class="cart-feedback">{{ lastAdded }} added · <NuxtLink class="text-link" to="/cart">View cart</NuxtLink></p>
        <NuxtLink class="text-link" to="/delivery">Delivery &amp; Help</NuxtLink>
      </div>
    </article>
  </main>
</template>
