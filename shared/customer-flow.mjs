const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const localDestinations = new Set(['/account', '/cart', '/checkout', '/my-orders', '/wishlist'])

export function validOrderReference(value) {
  return typeof value === 'string' && uuid.test(value)
}

export function customerDestination(value) {
  if (typeof value !== 'string') return '/account'
  if (/^\/products\/[1-9][0-9]{0,14}$/.test(value)) return value
  if (localDestinations.has(value)) return value
  return value.startsWith('/my-orders/') && validOrderReference(value.slice('/my-orders/'.length)) ? value : '/account'
}

export function restoreCheckoutAttempt(raw) {
  try {
    const item = JSON.parse(raw ?? 'null')
    if (!item || !validOrderReference(item.attempt_id) || typeof item.quote_token !== 'string' ||
      !item.quote_token || item.quote_token.length > 24000) return undefined
    return { attempt_id: item.attempt_id, quote_token: item.quote_token }
  } catch { return undefined }
}

export function checkoutAttempt(existing, quoteToken, cryptoProvider = globalThis.crypto) {
  if (existing) return existing
  if (!quoteToken) return undefined
  if (typeof cryptoProvider?.randomUUID !== 'function') {
    throw new Error('To confirm safely, open the store over HTTPS. For testing on this computer, use localhost.')
  }
  return { attempt_id: cryptoProvider.randomUUID(), quote_token: quoteToken }
}

export function readPasswordResetToken(fragment) {
  if (typeof fragment !== 'string' || !fragment.startsWith('#') || fragment.length > 128) return ''
  const params = new URLSearchParams(fragment.slice(1))
  const values = params.getAll('token')
  return values.length === 1 && /^[a-f0-9]{64}$/.test(values[0]) ? values[0] : ''
}
