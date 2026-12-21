export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const id = getRouterParam(event, 'id')
  const key = getRouterParam(event, 'key')
  if (String(config.storefrontDemo) === 'true' || !featuredSlideRouteId(id) || !featuredImageKey(key)) {
    throw createError({ statusCode: 404, statusMessage: 'Image not found' })
  }
  try {
    const response = await $fetch.raw<ArrayBuffer>('/api/store/featured-slides/' + id + '/image/' + key, {
      baseURL: posOrigin(config.posApiBase), responseType: 'arrayBuffer', timeout: 5000, retry: 0, redirect: 'error',
      headers: { Accept: 'image/jpeg, image/png, image/webp' },
    })
    const bytes = new Uint8Array(response._data ?? new ArrayBuffer(0))
    const mime = response.headers.get('content-type')
    if (!mime || !isFeaturedImage(bytes, mime)) throw new Error('Invalid featured image')
    setResponseHeaders(event, {
      'Content-Type': mime, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    })
    return bytes
  } catch {
    throw createError({ statusCode: 404, statusMessage: 'Image not found' })
  }
})
