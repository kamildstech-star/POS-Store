const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const localDestinations = new Set(['/account', '/cart', '/checkout', '/my-orders'])

export function validOrderReference(value) {
  return typeof value === 'string' && uuid.test(value)
}

export function customerDestination(value) {
  if (typeof value !== 'string') return '/account'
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

export function readPasswordResetToken(fragment) {
  if (typeof fragment !== 'string' || !fragment.startsWith('#') || fragment.length > 128) return ''
  const params = new URLSearchParams(fragment.slice(1))
  const values = params.getAll('token')
  return values.length === 1 && /^[a-f0-9]{64}$/.test(values[0]) ? values[0] : ''
}
