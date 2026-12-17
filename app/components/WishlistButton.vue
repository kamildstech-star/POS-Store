<script setup lang="ts">
import { productPath } from '#shared/product-links.mjs'
import type { Product } from '~/composables/useMarket'

const { product } = defineProps<{ product: Product }>()
const { customerState, announcement } = useMarket()
const { ids, state, pending, load, setSaved } = useWishlist()
const saved = computed(() => ids.value.includes(product.id))
const label = computed(() => 'Save ' + product.name + ' to wishlist')
const message = ref('')
async function toggle() {
  message.value = ''
  if (state.value === 'unavailable') {
    await load()
    if (state.value !== 'ready') message.value = 'Wishlist is unavailable. Try again.'
    return
  }
  const next = !saved.value
  try {
    if (await setSaved(product.id, next, product)) {
      announcement.value = product.name + (next ? ' saved to wishlist' : ' removed from wishlist')
    }
  } catch (error) { message.value = customerError(error, 'Could not update your wishlist. Try again.') }
}
</script>

<template>
  <div v-if="customerState === 'guest' || customerState === 'authenticated'" class="wishlist-control">
    <NuxtLink v-if="customerState === 'guest'" class="wishlist-heart" :aria-label="'Sign in to save ' + product.name" title="Sign in to save to wishlist"
      :to="{ path: '/sign-in', query: { next: productPath(product.id) } }">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20 3.7 12a4.9 4.9 0 0 1 7-6.8L12 6.5l1.3-1.3a4.9 4.9 0 0 1 7 6.8Z"/></svg>
    </NuxtLink>
    <button v-else type="button" class="wishlist-heart" :aria-label="label" :aria-pressed="saved" :title="saved ? 'Remove from wishlist' : 'Save to wishlist'"
      :disabled="state === 'pending' || state === 'idle' || pending.has(product.id)" @click="toggle">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20 3.7 12a4.9 4.9 0 0 1 7-6.8L12 6.5l1.3-1.3a4.9 4.9 0 0 1 7 6.8Z"/></svg>
    </button>
    <p v-if="message" class="wishlist-action-error" role="alert">{{ message }}</p>
  </div>
</template>
