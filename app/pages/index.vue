<script setup lang="ts">
const storeName = useStorefrontName()
import { formatPrice } from '#shared/catalog.mjs'
import { catalogCategoryIllustration } from '#shared/catalog-categories.mjs'
import { browseInput } from '#shared/catalog-api.mjs'
import { catalogLocation, catalogResultCount } from '#shared/catalog-navigation.mjs'
import { productPath } from '#shared/product-links.mjs'
import type { Product } from '~/composables/useMarket'
const { quantities, imageAvailable, hideBrokenImage, change, cartReady } = useMarket()
const route = useRoute()
const request = computed(() => browseInput(route.query))
const { data, error, status, refresh } = await useFetch<{
  products: Product[]; total: number; pages: number; page: number; categories: { name: string; count: number }[]
}>('/api/catalog', {
  key: computed(() => 'catalog-browse:' + JSON.stringify(request.value)),
  query: request,
})
const imageRoot = useRuntimeConfig().app.baseURL.replace(/\/$/, '') + '/images/'
const { search, requestedCategory, catalogOpen } = useCatalogNavigation()
const categories = computed(() => data.value?.categories.map(item => item.name) ?? [])
const category = requestedCategory
const displayed = computed(() => data.value?.products ?? [])
const total = computed(() => data.value?.total ?? 0)
const hasFilters = computed(() => Boolean(search.value || category.value))
const browsing = computed(() => hasFilters.value || catalogOpen.value || request.value.page > 1)
const categoryCovers = computed(() => (data.value?.categories ?? []).map(group => {
  const groupProducts = displayed.value.filter(p => p.category === group.name)
  const product = groupProducts.find(p => p.available && imageAvailable(p)) || groupProducts.find(p => imageAvailable(p))
  return { ...group, product, src: product?.image_url || imageRoot + catalogCategoryIllustration(group.name) }
}))
const pantryCategory = computed(() => categories.value.find(name => ['pantry', 'pantry staples'].includes(name.trim().toLowerCase())) || '')
function pageLink(page: number) {
  const target = catalogLocation({ q: search.value, category: category.value })
  return { ...target, query: { ...target.query, ...(page > 1 ? { page: String(page) } : {}) } }
}
const picks = reactive<Record<number, number>>({})
const lastAdded = shallowRef<{ id: number; count: number }>()
function remaining(product: Product) { return Math.max(0, 99 - (quantities.value[product.id] || 0)) }
function picked(product: Product) { return Math.min(Math.max(1, remaining(product)), picks[product.id] || 1) }
function step(product: Product, direction: number) {
  picks[product.id] = Math.max(1, Math.min(remaining(product), picked(product) + direction))
}
async function addProduct(product: Product, quantity: number) {
  if (!cartReady.value || !product.available || !remaining(product)) return
  const added = await change(product, quantity)
  if (added > 0) lastAdded.value = { id: product.id, count: added }
}
async function addPicked(product: Product) {
  await addProduct(product, picked(product))
  picks[product.id] = 1
}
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
      <div class="shell hero-inner">
        <div class="hero-copy">
          <p class="eyebrow">YOUR ONLINE GROCERY STORE</p>
          <h1 id="hero-title">Your everyday<br><span>grocery essentials.</span></h1>
          <p>From rice, daal and ghee to cold drinks and home essentials. Shop online and pay cash on delivery.</p>
          <div class="hero-actions"><NuxtLink class="gold" to="/?all=1#catalog">Shop groceries</NuxtLink><NuxtLink class="text-link" to="/delivery">How delivery works</NuxtLink></div>
        </div>
        <div class="hero-art"><div class="hero-product-stage"><img :src="imageRoot + 'faisalabad-essentials.webp'" width="1130" height="640" alt="Rice, ghee, lentils, cold drinks, toiletries and household essentials" fetchpriority="high"></div></div>
      </div>
    </section>
    <section class="shell service-strip" aria-label="Shopping and delivery">
      <div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h13v12H2zM15 9h4l3 4v4h-7M6 17v.5a2 2 0 1 0 4 0V17m7 0v.5a2 2 0 1 0 4 0V17"/></svg><p><strong>Faisalabad delivery</strong><small>Check the fee before ordering</small></p></div>
      <div><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18m-5 5h2"/></svg><p><strong>Cash on delivery</strong><small>Pay when your order arrives</small></p></div>
      <div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18C3 8 11 3 20 4c1 10-4 17-14 16M4 21l11-11"/></svg><p><strong>Everyday groceries</strong><small>Browse the categories or search by name</small></p></div>
    </section>
    <section v-if="!error && categoryCovers.length" id="departments" class="shell department-section" aria-labelledby="departments-title">
      <header class="home-section-title"><p class="eyebrow">FIND YOUR EVERYDAY ESSENTIALS</p><h2 id="departments-title">Shop by department</h2></header>
      <div class="department-grid" :data-size="categoryCovers.length">
        <NuxtLink v-for="item in categoryCovers" :key="item.name" class="department-tile" :aria-current="category === item.name ? 'true' : undefined" :to="catalogLocation({ category: item.name })" :prefetch="false">
          <img :src="item.src" :class="{ 'category-product-photo': item.product }" alt="" width="510" height="510" loading="lazy" @error="item.product && hideBrokenImage(item.product)">
          <span class="department-label"><strong>{{ item.name }}</strong><small>{{ catalogResultCount(item.count) }}</small></span>
        </NuxtLink>
      </div>
    </section>
    <section id="catalog" class="shell catalog" aria-labelledby="catalog-title">
      <div class="section-title"><div><p class="eyebrow">THE GROCERY AISLE</p><h2 id="catalog-title" tabindex="-1">{{ search.trim() ? 'Search results' : category || 'Check out our products' }}</h2></div><span v-if="!error && status !== 'pending'">{{ catalogResultCount(total) }}</span></div>
      <div v-if="categories.length" class="filters" aria-label="Product categories">
        <NuxtLink v-for="c in ['', ...categories]" :key="c" :aria-current="c === category && !search ? 'true' : undefined" :to="catalogLocation({ category: c })" :prefetch="false">{{ c || 'All products' }}</NuxtLink>
      </div>
      <div v-if="error" class="empty" role="alert"><p>Our catalog is temporarily unavailable.</p><button class="primary" type="button" @click="() => refresh()">Try again</button></div>
      <p v-else-if="status === 'pending'" class="empty" role="status">Loading groceries…</p>
      <div v-else-if="!displayed.length" class="empty">
        <p>{{ total ? 'There are no products on this page.' : hasFilters ? 'No products match your search.' : 'No products have been published yet.' }}</p>
        <NuxtLink v-if="total" class="primary" :to="pageLink(1)">First page</NuxtLink>
        <NuxtLink v-else-if="hasFilters" class="primary" to="/?all=1#catalog">Clear filters</NuxtLink>
      </div>
      <div v-else class="grid">
        <article v-for="p in displayed" :key="p.id" class="card">
          <WishlistButton :product="p" />
          <button class="photo" type="button" :aria-label="'Quick view: ' + p.name" @click="openProduct(p)">
            <img v-if="imageAvailable(p)" :src="p.image_url || undefined" @error="hideBrokenImage(p)" alt="" width="310" height="238" loading="lazy">
            <span v-else class="placeholder" aria-hidden="true">MS</span>
            <span v-if="!p.available" class="product-stock-ribbon" aria-hidden="true">Out of stock</span>
          </button>
          <div class="card-copy">
            <div class="card-meta"><h3><NuxtLink :to="productPath(p.id)" :prefetch="false">{{ p.name }}</NuxtLink></h3><strong>Rs. {{ formatPrice(p.price_minor) }}</strong></div>
            <div class="card-meta"><p class="unit">{{ p.unit || p.category }}</p><span v-if="p.available" class="availability">In stock</span><span v-else class="sr">Out of stock</span></div>
            <div class="card-actions">
              <div v-if="p.available" class="product-stepper" role="group" :aria-label="p.name + ' quantity'">
                <button type="button" :aria-label="'Decrease quantity for ' + p.name" :disabled="!cartReady || picked(p) <= 1" @click="step(p, -1)">−</button>
                <output :aria-label="'Selected quantity for ' + p.name">{{ picked(p) }}</output>
                <button type="button" :aria-label="'Increase quantity for ' + p.name" :disabled="!cartReady || picked(p) >= remaining(p)" @click="step(p, 1)">+</button>
              </div>
              <button v-if="p.available" class="primary card-cart" type="button" :disabled="!cartReady || !remaining(p)" :aria-label="'Add to cart: ' + p.name" @click="addPicked(p)">
                {{ remaining(p) ? 'Add to cart' : 'Cart limit reached' }}
              </button>
            </div>
            <p v-if="lastAdded?.id === p.id && quantities[p.id]" class="cart-feedback">{{ lastAdded.count }} added · <NuxtLink class="text-link" to="/cart">View cart</NuxtLink></p>
          </div>
        </article>
      </div>
      <NuxtLink v-if="!browsing && total > displayed.length && !error" class="gold all-products" to="/?all=1#catalog">View all products</NuxtLink>
      <nav v-else-if="browsing && !error && status === 'success' && displayed.length && (data?.pages || 1) > 1" class="catalog-pages" aria-label="Catalog pages">
        <NuxtLink v-if="request.page > 1" class="text-link" :to="pageLink(request.page - 1)" :prefetch="false">← Previous</NuxtLink>
        <span>Page {{ request.page }} of {{ data?.pages }}</span>
        <NuxtLink v-if="request.page < (data?.pages || 1)" class="text-link" :to="pageLink(request.page + 1)" :prefetch="false">Next →</NuxtLink>
      </nav>
    </section>
    <section class="pantry-feature" aria-labelledby="pantry-feature-title">
      <div class="shell pantry-layout">
        <div><p class="eyebrow">STOCK UP ON THE BASICS</p><h2 id="pantry-feature-title">Good meals start in the pantry.</h2><p>Pick up rice, daal, sugar and ghee for the recipes you come back to every week.</p><NuxtLink class="gold" :to="catalogLocation({ category: pantryCategory })">{{ pantryCategory ? 'Shop pantry staples' : 'Shop groceries' }}</NuxtLink></div>
        <div class="feature-visual" aria-hidden="true"><img :src="imageRoot + 'department-pantry.webp'" alt="" width="510" height="510" loading="lazy"><img :src="imageRoot + 'faisalabad-essentials.webp'" alt="" width="1130" height="640" loading="lazy"></div>
      </div>
    </section>
    <section id="about-store" class="shell home-story" aria-labelledby="about-title">
      <div class="story-visual" aria-hidden="true"><img :src="imageRoot + 'store-aisle.webp'" alt="" width="510" height="510" loading="lazy"><img :src="imageRoot + 'department-drinks.webp'" alt="" width="510" height="510" loading="lazy"></div>
      <div class="story-copy"><p class="eyebrow">{{ storeName }} · Faisalabad</p><h2 id="about-title">Our products, from pantry to home</h2><p>Shop pantry staples, cold drinks, toiletries, stationery and household essentials in one order. We use the store’s catalogue for prices and availability.</p><p>Enter your Faisalabad address at checkout, review the delivery charge, and pay cash when your order arrives.</p><div class="hero-actions"><NuxtLink class="primary" to="/delivery">Delivery &amp; Help</NuxtLink><NuxtLink class="text-link" to="/my-orders">Find your orders</NuxtLink></div></div>
    </section>
  </div>
  <dialog ref="dialog" class="dialog" aria-labelledby="product-dialog-title">
    <div class="dialog-title"><h2 id="product-dialog-title">{{ selected?.name }}</h2><button class="quiet close" aria-label="Close" autofocus type="button" @click="dialog?.close()">×</button></div>
    <template v-if="selected">
      <img v-if="imageAvailable(selected)" class="detail-image" :src="selected.image_url || undefined" @error="hideBrokenImage(selected)" :alt="selected.name">
      <p>{{ selected.description || selected.category }} <span v-if="selected.unit">· {{ selected.unit }}</span></p>
      <div class="buy"><strong>Rs. {{ formatPrice(selected.price_minor) }}</strong><button class="primary" type="button" :disabled="!cartReady || !selected.available || (quantities[selected.id] || 0) >= 99" @click="addProduct(selected, 1)">{{ selected.available ? 'Add to cart' : 'Out of stock' }}</button></div>
      <NuxtLink class="text-link product-dialog-link" :to="productPath(selected.id)" @click="dialog?.close()">View product page</NuxtLink>
      <p v-if="lastAdded?.id === selected.id && quantities[selected.id]" class="cart-feedback">{{ lastAdded.count }} added · <NuxtLink class="text-link" to="/cart" @click="dialog?.close()">View cart</NuxtLink></p>
    </template>
  </dialog>
</main>
</template>
