export const FEATURED_SLIDE_LIMIT = 12
export const FEATURED_IMAGE_BYTE_LIMIT = 2 * 1024 * 1024
const MAX_SLIDE_ID = 999_999_999_999_999
const imageKeyPattern = /^[a-f0-9]{64}$/

export function featuredImageKey(value: unknown): value is string {
  return typeof value === 'string' && value.length === 64 && imageKeyPattern.test(value)
}

export function featuredSlideId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= MAX_SLIDE_ID
}

export function featuredSlideRouteId(value: unknown): value is string {
  return typeof value === 'string' && /^[1-9][0-9]{0,14}$/.test(value) && featuredSlideId(Number(value)) && String(Number(value)) === value
}

export function publicFeaturedSlides(payload: unknown) {
  const rows = (payload as { slides?: unknown } | null)?.slides
  if (!Array.isArray(rows)) return []
  const ids = new Set<number>()
  const result: { id: number; name: string; image_key: string }[] = []
  for (const row of rows.slice(0, FEATURED_SLIDE_LIMIT)) {
    if (!row || !featuredSlideId(row.id) || ids.has(row.id) || !featuredImageKey(row.image_key) || typeof row.name !== 'string') continue
    const name = row.name.trim()
    if (!name || [...name].length > 100) continue
    ids.add(row.id)
    result.push({ id: row.id, name, image_key: row.image_key })
  }
  return result
}

export function isFeaturedImage(bytes: Uint8Array, mime: string | null) {
  const matches = (offset: number, signature: number[]) => signature.every((byte, index) => bytes[offset + index] === byte)
  if (!bytes.byteLength || bytes.byteLength > FEATURED_IMAGE_BYTE_LIMIT) return false
  if (mime === 'image/jpeg') return matches(0, [0xff, 0xd8, 0xff])
  if (mime === 'image/png') return matches(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  if (mime === 'image/webp') return matches(0, [0x52, 0x49, 0x46, 0x46]) && matches(8, [0x57, 0x45, 0x42, 0x50])
  return false
}
