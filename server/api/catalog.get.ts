import { demoCatalog, publicCatalog } from '#shared/catalog.mjs'
import { browseInput, itemIds, demoCatalogResponse, catalogResponse } from '#shared/catalog-api.mjs'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const demo = String(config.storefrontDemo) === 'true'
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const query = getQuery(event)
  const input = query.view === 'browse' ? browseInput({ ...query, all: query.limit === '24' ? '1' : undefined })
    : query.view === 'items' ? { view: 'items' as const, ids: itemIds(query.ids) } : null
  if (demo) return input ? { demo, ...demoCatalogResponse(demoCatalog, input) } : { demo, products: demoCatalog }
  try {
    // Empty carts don't need an upstream catalog request. Browse and cart/detail lookups are independent.
    if (input?.view === 'items' && !input.ids) return { demo, view: 'items', ids: '', products: [] }
    const upstream = await $fetch<{ products: unknown }>('/api/store/catalog', {
      baseURL: posOrigin(config.posApiBase), timeout: 5000, retry: 0, redirect: 'error',
      query: input ?? undefined, headers: { Accept: 'application/json' },
    })
    return input ? { demo, ...catalogResponse(upstream, input) } : { demo, products: publicCatalog(upstream.products) }
  } catch {
    // Connected mode must never mix demo prices or stock into the cart.
    throw createError({ statusCode: 503, statusMessage: 'Store catalog is temporarily unavailable' })
  }
})
