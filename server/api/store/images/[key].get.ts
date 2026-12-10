export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const key = getRouterParam(event, 'key') ?? ''
  if (String(config.storefrontDemo) === 'true' || !/^[1-9][0-9]{0,14}-[a-f0-9]{32}\.jpg$/.test(key)) {
    throw createError({ statusCode: 404, statusMessage: 'Image not found' })
  }
  try {
    const upstream = await $fetch.raw<ArrayBuffer>('/api/store/images/' + key, {
      baseURL: posOrigin(config.posApiBase), responseType: 'arrayBuffer',
      timeout: 5000, retry: 0, redirect: 'error', headers: { Accept: 'image/jpeg' },
    })
    const bytes = upstream._data
    if (!bytes || bytes.byteLength === 0 || bytes.byteLength > 2097152 || upstream.headers.get('content-type') !== 'image/jpeg') {
      throw new Error('Invalid image response')
    }
    setResponseHeaders(event, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
    return new Uint8Array(bytes)
  } catch {
    throw createError({ statusCode: 404, statusMessage: 'Image not found' })
  }
})
