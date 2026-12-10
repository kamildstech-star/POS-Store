export function posOrigin(value: string) {
  const base = new URL(value)
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password) throw new Error('Invalid POS API origin')
  return base.origin
}
