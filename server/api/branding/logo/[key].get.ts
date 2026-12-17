const rasterTypes = new Set(['image/png', 'image/jpeg', 'image/webp'])

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const key = getRouterParam(event, 'key') ?? ''
  if (String(config.storefrontDemo) === 'true' || !/^[a-f0-9]{64}$/.test(key)) {
    throw createError({ statusCode: 404, statusMessage: 'Logo not found' })
  }
  try {
    const upstream = await $fetch.raw<ArrayBuffer>('/api/store/branding/logo/' + key, {
      baseURL: posOrigin(config.posApiBase), responseType: 'arrayBuffer', timeout: 5000, retry: 0,
      redirect: 'error', headers: { Accept: 'image/png,image/jpeg,image/webp' },
    })
    const bytes = upstream._data
    const mime = upstream.headers.get('content-type') ?? ''
    if (!bytes || bytes.byteLength === 0 || bytes.byteLength > 1048576 || !rasterTypes.has(mime)) {
      throw new Error('Invalid logo response')
    }
    setResponseHeaders(event, {
      'Content-Type': mime, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    })
    return new Uint8Array(bytes)
  } catch {
    throw createError({ statusCode: 404, statusMessage: 'Logo not found' })
  }
})
