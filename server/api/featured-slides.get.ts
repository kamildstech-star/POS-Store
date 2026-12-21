export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  if (String(config.storefrontDemo) === 'true') return { slides: [] }
  try {
    const data = await $fetch<unknown>('/api/store/featured-slides', {
      baseURL: posOrigin(config.posApiBase),
      timeout: 3000, retry: 0, redirect: 'error', headers: { Accept: 'application/json' },
    })
    return { slides: publicFeaturedSlides(data) }
  } catch {
    // Optional homepage content must not interrupt shopping on older or unavailable POS APIs.
    return { slides: [] }
  }
})
