<script setup lang="ts">
import { filterCatalog, formatPrice } from '#shared/catalog.mjs'
import type { Product } from '~/composables/useMarket'
const { error, status, refresh, search, category, products, quantities, imageAvailable, hideBrokenImage, change, cartReady } = useMarket()
const categories = computed(() => [...new Set(products.value.map(p => p.category))])
const visible = computed(() => filterCatalog(products.value, search.value, category.value))
const selected = ref<Product>()
const dialog = ref<HTMLDialogElement>()
function openProduct(product: Product) {
  selected.value = product
  if (!dialog.value?.open) dialog.value?.showModal()
}
</script>
<template>
  <main>
  <div>
    <section class="hero" aria-labelledby="hero-title">
      <div class="shell hero-inner"><div class="hero-copy"><p class="eyebrow">MARKET SELECT</p><h1 id="hero-title">Good food,<br>every day.</h1><p>Fresh groceries, pantry essentials and more, delivered to your door.</p><a class="gold" href="#catalog">Shop groceries</a></div></div>
    </section>
    <section id="catalog" class="shell catalog" aria-labelledby="catalog-title">
      <div class="section-title"><div><p class="eyebrow">THE GROCERY AISLE</p><h2 id="catalog-title">{{ search.trim() ? 'Search results' : 'Shop groceries' }}</h2></div><span v-if="!error && status !== 'pending'">{{ visible.length }} products</span></div>
      <div v-if="categories.length" class="filters" aria-label="Product categories">
        <button v-for="c in ['', ...categories]" :key="c" type="button" :aria-pressed="c === category" @click="category = c">{{ c || 'All products' }}</button>
      </div>
      <div v-if="error" class="empty" role="alert"><p>Our catalog is temporarily unavailable.</p><button class="primary" type="button" @click="() => refresh()">Try again</button></div>
      <p v-else-if="status === 'pending'" class="empty" role="status">Loading groceries…</p>
      <div v-else-if="!visible.length" class="empty"><p>{{ products.length ? 'No products match your search.' : 'No products have been published yet.' }}</p><button v-if="search || category" class="primary" type="button" @click="search = ''; category = ''">Clear filters</button></div>
      <div v-else class="grid">
        <article v-for="p in visible" :key="p.id" class="card">
          <button class="photo" type="button" :aria-label="'View ' + p.name" @click="openProduct(p)">
            <img v-if="imageAvailable(p)" :src="p.image_url || undefined" @error="hideBrokenImage(p)" alt="" width="310" height="238" loading="lazy">
            <span v-else class="placeholder" aria-hidden="true">MS</span>
            <span v-if="!p.available" class="stock">Out of stock</span>
          </button>
          <div class="card-copy"><p class="unit">{{ p.unit || p.category }}</p><h3><button type="button" @click="openProduct(p)">{{ p.name }}</button></h3><div class="buy"><strong>Rs. {{ formatPrice(p.price_minor) }}</strong><button class="primary add" type="button" :disabled="!cartReady || !p.available || (quantities[p.id] || 0) >= 99" :aria-label="'Add ' + p.name + ' to cart'" @click="change(p, 1)">+ Add to cart</button></div></div>
        </article>
      </div>
    </section>
  </div>
  <dialog ref="dialog" class="dialog" aria-labelledby="product-dialog-title">
    <div class="dialog-title"><h2 id="product-dialog-title">{{ selected?.name }}</h2><button class="quiet close" aria-label="Close" autofocus type="button" @click="dialog?.close()">×</button></div>
    <template v-if="selected">
      <img v-if="imageAvailable(selected)" class="detail-image" :src="selected.image_url || undefined" @error="hideBrokenImage(selected)" :alt="selected.name">
      <p>{{ selected.description || selected.category }} <span v-if="selected.unit">· {{ selected.unit }}</span></p>
      <div class="buy"><strong>Rs. {{ formatPrice(selected.price_minor) }}</strong><button class="primary" type="button" :disabled="!cartReady || !selected.available || (quantities[selected.id] || 0) >= 99" @click="change(selected, 1)">{{ selected.available ? 'Add to cart' : 'Out of stock' }}</button></div>
    </template>
  </dialog>
</main>
</template>
