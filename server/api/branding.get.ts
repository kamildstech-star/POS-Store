export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const defaults = { name: 'Super Store', logo_key: null }
  if (String(config.storefrontDemo) === 'true') return defaults
  try {
    const data = await $fetch<{ name?: unknown; logo_key?: unknown }>('/api/store/branding', {
      baseURL: posOrigin(config.posApiBase), timeout: 2500, retry: 0, redirect: 'error',
      headers: { Accept: 'application/json' },
    })
    if (typeof data?.name !== 'string' || !data.name.trim() || data.name.length > 120 || /[\u0000-\u001f\u007f]/.test(data.name)) return defaults
    return { name: data.name, logo_key: typeof data.logo_key === 'string' && /^[a-f0-9]{64}$/.test(data.logo_key) ? data.logo_key : null }
  } catch {
    // Branding is optional during upgrades and must not block the store or checkout.
    return defaults
  }
})
