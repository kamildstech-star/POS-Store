<script setup lang="ts">
type Slide = { id: number; name: string; image_key: string }

const { data } = useFetch<{ slides: Slide[] }>('/api/featured-slides', {
  key: 'storefront-featured-slides', lazy: true,
})
const imageRoot = useRuntimeConfig().app.baseURL.replace(/\/$/, '') + '/api/featured-slides/'
const slides = computed(() => data.value?.slides ?? [])
const selected = ref(0)
const position = computed(() => Math.min(selected.value, Math.max(0, slides.value.length - 1)))
const slide = computed(() => slides.value[position.value])
const imageSrc = computed(() => slide.value
  ? imageRoot + slide.value.id + '/image/' + slide.value.image_key
  : '')
const failedImages = reactive(new Set<string>())
function move(step: number) {
  const count = slides.value.length
  if (count > 1) selected.value = (position.value + step + count) % count
}
function markImageFailed(event: Event) {
  const url = (event.currentTarget as HTMLImageElement)?.getAttribute('src')
  if (url) failedImages.add(url)
}
</script>

<template>
  <section v-if="slide" class="shell featured-products" aria-labelledby="featured-products-title" aria-roledescription="carousel"
    @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)">
    <div class="featured-frame">
      <div class="featured-header">
        <h2 id="featured-products-title">Featured products</h2>
        <div v-if="slides.length > 1" class="featured-controls">
          <button type="button" aria-label="Previous featured product" @click="move(-1)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>
          </button>
          <span aria-hidden="true">{{ position + 1 }} / {{ slides.length }}</span>
          <button type="button" aria-label="Next featured product" @click="move(1)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
          </button>
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div class="featured-slide" role="group" aria-roledescription="slide" :aria-label="`${position + 1} of ${slides.length}`">
          <div class="featured-photo">
            <img v-if="!failedImages.has(imageSrc)" :key="imageSrc" :src="imageSrc" alt="" loading="lazy" decoding="async" @error="markImageFailed">
            <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16l-1 13H5L4 7Zm4 0V6a4 4 0 0 1 8 0v1"/></svg>
          </div>
          <h3>{{ slide.name }}</h3>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.featured-products{margin-block:4px 28px}
.featured-frame{overflow:hidden;border:1px solid var(--line);border-radius:20px;background:var(--shop-soft)}
.featured-header{display:flex;align-items:center;justify-content:space-between;gap:8px 16px;flex-wrap:wrap;padding:clamp(12px,2.4vw,24px) clamp(14px,3.4vw,38px)}
.featured-header h2{font-size:clamp(1.18rem,2.8vw,1.9rem);line-height:1.15}
.featured-controls{display:flex;align-items:center;gap:clamp(6px,1.4vw,14px);font-size:.8rem;color:var(--muted);font-variant-numeric:tabular-nums}
.featured-controls button{display:grid;place-items:center;min-width:44px;min-height:44px;border-radius:50%;border:1px solid var(--line);background:white;color:var(--wine)}
.featured-controls button:hover{background:var(--wine);border-color:var(--wine);color:white}
.featured-slide{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:clamp(16px,4vw,50px);padding:clamp(14px,3.4vw,38px);padding-top:0}
.featured-photo{width:100%;aspect-ratio:2/1;display:grid;place-items:center;overflow:hidden;border-radius:14px;background:#e4f1dd;color:var(--wine)}
.featured-photo img{display:block;width:100%;height:100%;min-height:0;object-fit:contain}
.featured-photo svg{width:48px;height:48px}
.featured-slide h3{font-size:clamp(1.55rem,4vw,3.1rem);line-height:1.12;letter-spacing:-.03em;overflow-wrap:anywhere}
@media(max-width:575px){.featured-products{margin-bottom:18px}.featured-slide{grid-template-columns:minmax(0,1fr)}.featured-photo{aspect-ratio:2/1}}
</style>
