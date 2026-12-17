<script setup lang="ts">
import { formatPrice } from '#shared/catalog.mjs'
const { cart, cartReady, cartLookupReady, items, count, subtotal, missingItems, checkoutEnabled, acceptingOrders, customerState, error, refresh,
  imageAvailable, hideBrokenImage, change, removeItem } = useMarket()
useSeoMeta({ title: 'Cart', robots: 'noindex' })
</script>
<template>
  <main class="market-page shell">
    <NuxtLink class="text-link market-back" to="/?all=1#catalog">← Continue shopping</NuxtLink>
    <header class="market-title"><p class="eyebrow">YOUR BASKET</p><h1>Your cart</h1><p v-if="cartReady" class="muted">{{ count }} {{ count === 1 ? 'item' : 'items' }}</p></header>
    <div v-if="error" class="market-panel gate-panel" role="alert"><p>Could not check the catalog. Your saved cart hasn’t changed.</p><button type="button" class="primary" @click="() => refresh()">Try again</button></div>
    <p v-else-if="!cartReady || (items.length && !cartLookupReady)" class="market-panel" role="status">Loading your cart…</p>
    <div v-else-if="!items.length" class="market-panel gate-panel"><h2>Your cart is empty</h2><p>Browse groceries and add the items you’d like to order.</p><NuxtLink class="primary" to="/?all=1#catalog">Shop groceries</NuxtLink></div>
    <div v-else class="market-columns">
      <section class="market-panel" aria-label="Cart items">
        <ul class="market-cart-lines">
          <li v-for="p in cart" :key="p.id">
            <div class="market-thumb"><img v-if="imageAvailable(p)" :src="p.image_url || undefined" @error="hideBrokenImage(p)" alt="" width="72" height="72"><span v-else aria-hidden="true">MS</span></div>
            <div class="market-cart-description"><h2>{{ p.name }}</h2><p class="muted">{{ p.unit || p.category }}</p>
              <span v-if="!p.available" class="market-tag">Out of stock</span>
              <button type="button" class="text-link" :aria-label="'Remove ' + p.name + ' from cart'" @click="removeItem(p.id)">Remove</button></div>
            <div class="stepper"><button type="button" :aria-label="'Remove one ' + p.name" @click="change(p, -1)">−</button><span :aria-label="'Quantity ' + p.quantity">{{ p.quantity }}</span><button type="button" :aria-label="'Add one ' + p.name" :disabled="!p.available || p.quantity >= 99" @click="change(p, 1)">+</button></div>
            <strong v-if="p.available" class="market-line-total">Rs. {{ formatPrice(p.price_minor * p.quantity) }}</strong>
          </li>
          <li v-for="item in missingItems" :key="item.product_id" class="market-missing"><span>{{ item.name }} is no longer listed.</span><button type="button" class="text-link" @click="removeItem(item.product_id)">Remove</button></li>
        </ul>
      </section>
      <aside class="market-panel market-summary">
        <h2>Order summary</h2>
        <p class="total"><span>Estimated subtotal</span><strong>Rs. {{ formatPrice(subtotal) }}</strong></p>
        <p class="muted">Delivery and final availability are confirmed at checkout.</p>
        <NuxtLink class="text-link" to="/delivery">Check Faisalabad delivery and fees</NuxtLink>
        <NuxtLink v-if="checkoutEnabled" class="primary" to="/checkout">{{ acceptingOrders ? 'Continue to checkout' : 'Open checkout' }}</NuxtLink>
        <p v-if="checkoutEnabled && !acceptingOrders" class="notice">New orders are paused. Open checkout only if you need to check an earlier attempt.</p>
        <p v-if="!checkoutEnabled && customerState === 'loading'" role="status">Checking checkout availability…</p>
        <p v-else-if="!checkoutEnabled" class="notice">Checkout isn’t enabled here. Cart items don’t reserve stock.</p>
      </aside>
    </div>
  </main>
</template>
