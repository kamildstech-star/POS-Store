<script setup lang="ts">
import { formatPrice } from '#shared/catalog.mjs'
import { productPath } from '#shared/product-links.mjs'
import type { Product } from '~/composables/useMarket'

useSeoMeta({ title: 'Wishlist', robots: 'noindex' })
const { customerState, cartReady, change, imageAvailable, hideBrokenImage } = useMarket()
const { ids, products, state, pending, load, setSaved } = useWishlist()
const message = ref('')
const error = ref('')
const unavailableIds = computed(() => ids.value.filter(id => !products.value.some(p => p.id === id)))
onMounted(() => { if (customerState.value === 'authenticated') void load() })
async function remove(id: number) {
  message.value = ''
  error.value = ''
  try {
    if (await setSaved(id, false)) message.value = 'Removed from wishlist.'
  } catch (err) { error.value = customerError(err, 'Could not remove the item. Try again.') }
}
async function add(product: Product) {
  message.value = ''
  error.value = ''
  if (!product.available || !cartReady.value) return
  if (await change(product, 1)) message.value = product.name + ' added to your cart.'
  else error.value = 'This item has reached the cart quantity limit.'
}
</script>

<template>
  <main class="shell market-page">
    <header class="market-title"><p class="eyebrow">SAVED FOR LATER</p><h1>Your wishlist</h1><p class="muted">Saving an item doesn’t reserve stock or add it to your cart.</p></header>
    <CustomerGate>
      <p v-if="state === 'idle' || state === 'pending'" class="market-panel" role="status">Loading your wishlist…</p>
      <section v-else-if="state === 'unavailable'" class="market-panel gate-panel">
        <p role="alert">Could not load your wishlist.</p><button class="primary" type="button" @click="load">Try again</button>
      </section>
      <section v-else class="market-panel" aria-label="Saved products">
        <div class="wishlist-toolbar">
          <NuxtLink class="text-link" to="/?all=1#catalog">Browse products</NuxtLink>
          <NuxtLink class="text-link" to="/cart">View cart</NuxtLink>
        </div>
        <p v-if="message" class="notice" role="status">{{ message }}</p>
        <p v-if="error" class="notice" role="alert">{{ error }}</p>
        <p v-if="!ids.length" class="muted">No saved products yet. Tap the heart on a product to save it for later.</p>
        <ul v-else class="wishlist-list">
          <li v-for="product in products" :key="product.id">
            <div class="market-thumb"><img v-if="imageAvailable(product)" :src="product.image_url || undefined" alt="" width="72" height="72" @error="hideBrokenImage(product)"><span v-else aria-hidden="true">MS</span></div>
            <div class="wishlist-product-text">
              <h2><NuxtLink :to="productPath(product.id)">{{ product.name }}</NuxtLink></h2>
              <p class="muted">Rs. {{ formatPrice(product.price_minor) }}<template v-if="product.unit"> · {{ product.unit }}</template></p>
              <span class="availability" :class="{ depleted: !product.available }">{{ product.available ? 'In stock' : 'Out of stock' }}</span>
            </div>
            <div class="market-actions">
              <button v-if="product.available" class="primary" type="button" :disabled="!cartReady" :aria-label="'Add to cart: ' + product.name" @click="add(product)">Add to cart</button>
              <button class="text-link" type="button" :disabled="pending.has(product.id)" :aria-label="'Remove ' + product.name + ' from wishlist'" @click="remove(product.id)">Remove</button>
            </div>
          </li>
          <li v-for="id in unavailableIds" :key="id" class="wishlist-unlisted">
            <p>This saved product is no longer listed.</p>
            <button class="text-link" type="button" :disabled="pending.has(id)" @click="remove(id)">Remove</button>
          </li>
        </ul>
      </section>
    </CustomerGate>
  </main>
</template>
