import { publicCatalog } from '#shared/catalog.mjs'

const sessionCookie = 'market_select_customer'
const cookieOptions = { httpOnly: true, sameSite: 'lax' as const, path: '/api/customer', maxAge: 7 * 86400 }

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' })
  const config = useRuntimeConfig(event)
  const path = getRouterParam(event, 'path') ?? ''
  const method = getMethod(event)
  const demo = String(config.storefrontDemo) === 'true'
  if (path === 'status' && method === 'GET') {
    if (demo) return { enabled: false, password_reset_enabled: false, accepting_orders: false, delivery_zones: [] }
    try {
      const status = await $fetch<{ enabled: boolean; password_reset_enabled?: boolean; accepting_orders?: boolean; delivery_zones?: unknown[] }>('/api/store/checkout/status', {
        baseURL: posOrigin(config.posApiBase), timeout: 4000, redirect: 'error', retry: 0,
      })
      if (typeof status?.enabled !== 'boolean') throw new Error('Invalid account status')
      const enabled = status.enabled
      return { enabled, password_reset_enabled: enabled && status.password_reset_enabled === true,
        accepting_orders: enabled && status.accepting_orders === true,
        delivery_zones: enabled && Array.isArray(status.delivery_zones) ? status.delivery_zones : [] }
    } catch {
      throw createError({ statusCode: 503, statusMessage: 'The account service is temporarily unavailable' })
    }
  }
  if (demo) throw createError({ statusCode: 404 })
  const uuid = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'
  const wishlistItem = /^wishlist\/[1-9][0-9]{0,14}$/.test(path)
  const identity = path === 'wishlist' || wishlistItem || ['register', 'login', 'logout', 'session', 'address', 'forgot-password', 'reset-password'].includes(path)
  const readOrder = new RegExp('^orders/(?:attempts/)?' + uuid + '$').test(path)
  const allowed = method === 'GET' ? ['orders', 'session', 'wishlist'].includes(path) || readOrder
    : method === 'POST' ? ['register', 'login', 'logout', 'quote', 'orders', 'forgot-password', 'reset-password'].includes(path)
    : method === 'PUT' && (path === 'address' || wishlistItem)
  if (!allowed) throw createError({ statusCode: 404 })
  const url = getRequestURL(event)
  if (method !== 'GET') {
    if (getHeader(event, 'origin') !== url.origin) throw createError({ statusCode: 403, statusMessage: 'Same-origin request required' })
    if (!getHeader(event, 'content-type')?.startsWith('application/json')) throw createError({ statusCode: 415 })
    if (Number(getHeader(event, 'content-length') ?? '0') > 32768) throw createError({ statusCode: 413 })
  }
  let body: string | undefined
  if (method !== 'GET') {
    body = await readRawBody(event)
    if (!body || Buffer.byteLength(body) > 32768) throw createError({ statusCode: 413 })
    try { const parsed = JSON.parse(body); if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw Error() }
    catch { throw createError({ statusCode: 400 }) }
  }
  const upstreamPath = identity ? 'customer/' + path : path === 'quote' ? 'checkout/quote' : path
  const token = getCookie(event, sessionCookie)
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (!['forgot-password', 'reset-password'].includes(path) && token && /^[a-f0-9]{64}$/.test(token)) headers.Authorization = 'Bearer ' + token
  if (body) headers['Content-Type'] = 'application/json'
  const cookie = { ...cookieOptions, secure: url.protocol === 'https:' }
  try {
    const query = path === 'orders' && method === 'GET' ? { page: getQuery(event).page } : undefined
    const response = await $fetch.raw<Record<string, unknown>>('/api/store/' + upstreamPath, {
      baseURL: posOrigin(config.posApiBase), method, body, headers, query,
      timeout: 8000, retry: 0, redirect: 'error',
    })
    const data = response._data ?? {}
    if (path === 'login' || path === 'register') {
      if (typeof data.token !== 'string' || !/^[a-f0-9]{64}$/.test(data.token)) throw new Error('Invalid session response')
      setCookie(event, sessionCookie, data.token, cookie)
    }
    if (path === 'logout' || path === 'reset-password') deleteCookie(event, sessionCookie, cookie)
    if (path === 'wishlist') {
      if (!Array.isArray(data.ids) || data.ids.length > 100 || !data.ids.every(id => Number.isSafeInteger(id) && id > 0)) {
        throw new Error('Invalid wishlist response')
      }
      setResponseStatus(event, response.status)
      return { ids: data.ids, products: publicCatalog(data.products).filter(row => (data.ids as number[]).includes(row.id)) }
    }
    delete data.token
    setResponseStatus(event, response.status)
    return data
  } catch (error: any) {
    const status = error?.response?.status
    if (status === 401) deleteCookie(event, sessionCookie, cookie)
    if ([400, 401, 403, 404, 409, 422, 423, 429].includes(status)) {
      const errors = error.response._data?.errors
      const message = typeof error.response._data?.message === 'string' ? error.response._data.message : 'Please try again.'
      setResponseStatus(event, status)
      return { message, errors }
    }
    setResponseStatus(event, 503)
    return { message: 'The shop is temporarily unavailable. Retry the same order if you were placing one.' }
  }
})
