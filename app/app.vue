<script setup lang="ts">
import { cartLines, filterCatalog, formatPrice, sanitizeCart, updateCart } from '#shared/catalog.mjs'

type Product = { id: number; name: string; category: string; unit: string; description: string; price_minor: number; image_url: string | null; available: boolean }
useSeoMeta({ title: 'Market Select | Super Store', description: 'Shop groceries and everyday essentials from Super Store.' })
const { data, error, status, refresh } = await useFetch<{ demo: boolean; products: Product[] }>('/api/catalog')
const mode = computed(() => data.value ? (data.value.demo ? 'demo' : 'connected') : '')
const search = ref('')
const category = ref('')
const products = computed(() => data.value?.products ?? [])
const categories = computed(() => [...new Set(products.value.map(p => p.category))])
const visible = computed(() => filterCatalog(products.value, search.value, category.value))
const quantities = ref<Record<number, number>>({})
const cart = computed(() => cartLines(products.value, quantities.value))
const count = computed(() => cart.value.reduce((sum, p) => sum + p.quantity, 0))
const subtotal = computed(() => cart.value.filter(p => p.available).reduce((sum, p) => sum + p.quantity * p.price_minor, 0))
const announcement = ref('')
const brokenImages = ref<Record<string, boolean>>({})
function imageAvailable(product: Product) {
  return product.image_url && !brokenImages.value[product.image_url]
}
function hideBrokenImage(product: Product) {
  if (product.image_url) brokenImages.value[product.image_url] = true
}
const dialog = ref<HTMLDialogElement>()
const view = ref<'cart' | 'product' | 'account' | 'checkout'>('cart')
const selected = ref<Product>()
const checkoutEnabled = ref(false)
const items = computed(() => Object.entries(quantities.value).map(([id, quantity]) => {
  const p = products.value.find(product => product.id === Number(id))
  return { product_id: Number(id), quantity, expected_price_minor: p?.price_minor ?? null, name: p?.name ?? 'Product #' + id }
}))
const missingItems = computed(() => items.value.filter(i => i.expected_price_minor === null))
function saveCart() {
  if (storageKey) try { localStorage.setItem(storageKey, JSON.stringify(quantities.value)) } catch {}
}
function removeItem(id: number) {
  const remaining = { ...quantities.value }; delete remaining[id]; quantities.value = remaining; saveCart()
}
function onOrdered(order: { lines: { product_id: number; quantity: number }[] }) {
  for (const line of order.lines) {
    const remaining = (quantities.value[line.product_id] ?? 0) - line.quantity
    if (remaining <= 0) removeItem(line.product_id)
    else quantities.value = { ...quantities.value, [line.product_id]: remaining }
  }
  saveCart()
  void refresh()
}
let storageKey = ''
function loadCart(currentMode: string) {
  if (!currentMode) return
  storageKey = 'market-select-cart-' + currentMode
  try { quantities.value = sanitizeCart(JSON.parse(localStorage.getItem(storageKey) ?? '{}')) } catch { quantities.value = {} }
}
onMounted(() => {
  loadCart(mode.value)
  watch(mode, loadCart)
  $fetch<{ enabled: boolean }>('/api/customer/status').then(result => { checkoutEnabled.value = result.enabled }).catch(() => {})
})
function change(p: Product, delta: number) {
  quantities.value = updateCart(quantities.value, p, delta)
  if (storageKey) try { localStorage.setItem(storageKey, JSON.stringify(quantities.value)) } catch {}
  announcement.value = p.name + ': ' + (quantities.value[p.id] || 0) + ' in cart'
}
function open(kind: 'cart' | 'product' | 'account' | 'checkout', product?: Product) {
  view.value = kind
  selected.value = product
  if (!dialog.value?.open) dialog.value?.showModal()
}
function showSearch() {
  document.getElementById('catalog')?.scrollIntoView({ block: 'start' })
}
</script>

<template>
  <div class="cod"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h13v12H2zM15 9h4l3 4v4h-7M6 17v.5a2 2 0 1 0 4 0V17m7 0v.5a2 2 0 1 0 4 0V17"/></svg> Cash on Delivery <span v-if="data?.demo">· Demo catalog</span></div>
  <header class="top shell">
    <a class="brand" href="/" aria-label="Super Store home">Super Store</a>
    <form class="search" role="search" @submit.prevent="showSearch">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg>
      <label class="sr" for="grocery-search">Search groceries</label>
      <input id="grocery-search" v-model="search" type="search" placeholder="Search groceries" maxlength="100" @input="category = ''">
    </form>
    <div class="account">
      <button class="quiet" type="button" @click="open('account')"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2z"/></svg><span>Account</span></button>
      <button class="quiet" type="button" @click="open('cart')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 3h3l3 12h12l2-8H6"/><circle cx="9" cy="19" r="1"/><circle cx="18" cy="19" r="1"/></svg><span>Cart</span><b class="count">{{ count }}</b></button>
    </div>
  </header>
  <main>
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
          <button class="photo" type="button" :aria-label="'View ' + p.name" @click="open('product', p)">
            <img v-if="imageAvailable(p)" :src="p.image_url || undefined" @error="hideBrokenImage(p)" alt="" width="310" height="238" loading="lazy">
            <span v-else class="placeholder" aria-hidden="true">MS</span>
            <span v-if="!p.available" class="stock">Out of stock</span>
          </button>
          <div class="card-copy"><p class="unit">{{ p.unit || p.category }}</p><h3><button type="button" @click="open('product', p)">{{ p.name }}</button></h3><div class="buy"><strong>Rs. {{ formatPrice(p.price_minor) }}</strong><button class="primary add" type="button" :disabled="!p.available || (quantities[p.id] || 0) >= 99" :aria-label="'Add ' + p.name + ' to cart'" @click="change(p, 1)">+ Add to cart</button></div></div>
        </article>
      </div>
    </section>
  </main>
  <footer class="shell footer"><span>Super Store · Market Select</span><span>Cash on delivery · PKR</span></footer>
  <p class="sr" role="status">{{ announcement }}</p>

  <dialog ref="dialog" class="dialog" aria-labelledby="dialog-title">
    <div class="dialog-title"><h2 id="dialog-title">{{ view === 'cart' ? 'Your cart' : view === 'account' ? 'Your account' : view === 'checkout' ? 'Checkout' : selected?.name }}</h2><button class="quiet close" aria-label="Close" autofocus type="button" @click="dialog?.close()">×</button></div>
    <template v-if="view === 'cart'">
      <p v-if="!items.length">Your cart is empty.</p>
      <ul v-else class="cart-list">
        <li v-for="p in cart" :key="p.id"><div><strong>{{ p.name }}</strong><small>{{ p.available ? 'Rs. ' + formatPrice(p.price_minor * p.quantity) : 'Now out of stock' }}</small></div><div class="stepper"><button type="button" :aria-label="'Remove one ' + p.name" @click="change(p, -1)">−</button><span :aria-label="'Quantity ' + p.quantity">{{ p.quantity }}</span><button type="button" :aria-label="'Add one ' + p.name" :disabled="!p.available || p.quantity >= 99" @click="change(p, 1)">+</button></div></li>
      </ul>
      <p v-if="cart.length" class="total"><span>Estimated subtotal</span><strong>Rs. {{ formatPrice(subtotal) }}</strong></p>
      <ul v-if="missingItems.length" class="cart-list"><li v-for="item in missingItems" :key="item.product_id"><span>{{ item.name }} is no longer listed.</span><button type="button" class="quiet" @click="removeItem(item.product_id)">Remove</button></li></ul>
      <button v-if="checkoutEnabled && items.length" type="button" class="primary checkout-launch" @click="open('checkout')">Continue to checkout</button>
      <p v-if="!checkoutEnabled" class="notice">Checkout isn't enabled here. Adding items doesn't place an order or reserve stock.</p>
    </template>
    <template v-else-if="view === 'account' || view === 'checkout'">
      <StoreCheckout v-if="checkoutEnabled" :checkout="view === 'checkout'" :items="items" @back="open('cart')" @ordered="onOrdered" @remove="removeItem" />
      <p v-else class="notice">Customer sign-in and order history aren't enabled here.</p>
    </template>
    <template v-else-if="selected">
      <img v-if="imageAvailable(selected)" class="detail-image" :src="selected.image_url || undefined" @error="hideBrokenImage(selected)" :alt="selected.name">
      <p>{{ selected.description || selected.category }} <span v-if="selected.unit">· {{ selected.unit }}</span></p>
      <div class="buy"><strong>Rs. {{ formatPrice(selected.price_minor) }}</strong><button class="primary" type="button" :disabled="!selected.available || (quantities[selected.id] || 0) >= 99" @click="change(selected, 1)">{{ selected.available ? 'Add to cart' : 'Out of stock' }}</button></div>
    </template>
  </dialog>
</template>

<style src="./market.css"></style>
