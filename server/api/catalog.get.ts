import { demoCatalog, publicCatalog } from '../../shared/catalog.mjs'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  if (String(config.storefrontDemo) === 'true') return { demo: true, products: demoCatalog }
  try {
    const upstream = await $fetch<{ products: unknown }>('/api/store/catalog', {
      baseURL: posOrigin(config.posApiBase), timeout: 5000, retry: 0, redirect: 'error',
      headers: { Accept: 'application/json' },
    })
    return { demo: false, products: publicCatalog(upstream.products) }
  } catch {
    // Never fall back to sample prices or stock in connected mode.
    throw createError({ statusCode: 503, statusMessage: 'Store catalog is temporarily unavailable' })
  }
})
