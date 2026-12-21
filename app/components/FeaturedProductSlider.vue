<script setup lang="ts">
type Slide = { id: number, name: string, image_key: string }

const { data } = useFetch<{ slides: Slide[] }>('/api/featured-slides', {
  key: 'storefront-featured-slides', lazy: true,
})
const imageRoot = useRuntimeConfig().app.baseURL.replace(/\/$/, '') + '/api/featured-slides/'
const slides = computed(() => data.value?.slides ?? [])
const selected = ref(0)
const direction = ref<-1 | 0 | 1>(0)
const position = computed(() => Math.min(selected.value, Math.max(0, slides.value.length - 1)))
const slide = computed(() => slides.value[position.value])
const imageSrc = computed(() => slide.value
  ? imageRoot + slide.value.id + '/image/' + slide.value.image_key
  : '')
const failedImages = reactive(new Set<string>())

function move(step: -1 | 1) {
  const count = slides.value.length
  if (count < 2) return
  direction.value = step
  selected.value = (position.value + step + count) % count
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
      <h2 id="featured-products-title">Featured products</h2>
      <div class="featured-stage">
        <button v-if="slides.length > 1" type="button" class="featured-arrow featured-previous" aria-label="Previous featured product" @click="move(-1)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>
        </button>
        <div class="featured-slide" role="group" aria-roledescription="slide" :aria-label="`${position + 1} of ${slides.length}`" aria-live="polite" aria-atomic="true">
          <div class="featured-photo">
            <img v-if="!failedImages.has(imageSrc)" :key="imageSrc"
              :class="direction === 1 ? 'glide-from-right' : direction === -1 ? 'glide-from-left' : undefined"
              :src="imageSrc" alt="" loading="lazy" decoding="async" @error="markImageFailed">
            <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16l-1 13H5L4 7Zm4 0V6a4 4 0 0 1 8 0v1"/></svg>
          </div>
          <h3>{{ slide.name }}</h3>
        </div>
        <button v-if="slides.length > 1" type="button" class="featured-arrow featured-next" aria-label="Next featured product" @click="move(1)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </button>
      </div>
      <div v-if="slides.length > 1" class="featured-dots" aria-hidden="true">
        <span v-for="(item, index) in slides" :key="item.id" :class="{ 'is-current': index === position }"></span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.featured-products{margin-block:4px 28px}
.featured-frame{border:1px solid var(--line);border-radius:24px;background:var(--shop-soft);padding:clamp(16px,3vw,32px);text-align:center}
.featured-frame h2{font-size:clamp(1.08rem,2vw,1.45rem);line-height:1.2;margin:0 0 clamp(12px,2vw,22px)}
.featured-stage{--image-height:clamp(128px,23vw,254px);display:grid;grid-template-columns:minmax(44px,1fr) minmax(0,3fr) minmax(44px,1fr);align-items:start;gap:clamp(4px,1.5vw,16px)}
.featured-slide{grid-column:2;grid-row:1;min-width:0}
.featured-arrow{grid-row:1;display:grid;place-items:center;justify-self:center;align-self:start;width:clamp(44px,5vw,52px);aspect-ratio:1;margin-top:calc(var(--image-height) / 2);transform:translateY(-50%);border:1px solid var(--line);border-radius:50%;background:#fff;color:var(--wine)}
.featured-arrow:focus-visible{outline:2px solid var(--wine);outline-offset:3px}
.featured-arrow:hover,.featured-next{background:var(--wine);border-color:var(--wine);color:#fff}
.featured-next:hover{filter:brightness(1.15)}
.featured-previous{grid-column:1}
.featured-next{grid-column:3}
.featured-photo{height:var(--image-height);display:grid;place-items:center;overflow:hidden;color:var(--wine)}
.featured-photo img{display:block;width:100%;height:100%;min-height:0;object-fit:contain}
.featured-photo svg{width:44px;height:44px}
.featured-slide h3{margin:clamp(10px,2vw,20px) 0 0;font-size:clamp(1.25rem,3.5vw,2.65rem);line-height:1.12;letter-spacing:-.025em;overflow-wrap:anywhere}
.featured-dots{display:flex;justify-content:center;gap:7px;margin-top:clamp(12px,2.5vw,24px)}
.featured-dots span{width:6px;height:6px;border-radius:999px;background:var(--wine);opacity:.35}
.featured-dots .is-current{width:11px;opacity:1}

.glide-from-right,.glide-from-left{animation:featured-glide 420ms cubic-bezier(.22,.61,.36,1) both}
.glide-from-right{--start-offset:clamp(16px,5vw,64px)}
.glide-from-left{--start-offset:clamp(-64px,-5vw,-16px)}
@keyframes featured-glide{
  from{opacity:0;transform:translateX(var(--start-offset)) scale(.86)}
  to{opacity:1;transform:translateX(0) scale(1)}
}
@media(prefers-reduced-motion:reduce){.glide-from-right,.glide-from-left{animation:none}}
@media(max-width:575px){.featured-products{margin-bottom:18px}.featured-frame{border-radius:18px}}
</style>
