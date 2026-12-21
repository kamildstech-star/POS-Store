import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  FEATURED_SLIDE_LIMIT, FEATURED_IMAGE_BYTE_LIMIT,
  featuredImageKey, featuredSlideRouteId, isFeaturedImage, publicFeaturedSlides,
} from '../server/utils/featured-slides.ts'

const key = 'a'.repeat(64)
test('featured slides keep POS order and disallow untrusted URLs, duplicates and extra fields', () => {
  assert.deepEqual(publicFeaturedSlides({ slides: [
    { id: 9, name: ' Qaita rice ', image_key: key, storage: '/private/image' },
    { id: 2, name: 'Red lentils', image_key: key, url: 'https://example.test' },
    { id: 9, name: 'Duplicate', image_key: key },
    { id: 3, name: 'Bad image', image_key: 'https://example.test/img.png' },
    { id: 4, name: '  ', image_key: key },
    { id: 5, name: 'x'.repeat(101), image_key: key },
    { id: 1000000000000000, name: 'ID out of range', image_key: key },
    null,
  ] }), [{ id: 9, name: 'Qaita rice', image_key: key }, { id: 2, name: 'Red lentils', image_key: key }])
  assert.deepEqual(publicFeaturedSlides(null), [])
  assert.deepEqual(publicFeaturedSlides({ slides: {} }), [])
  assert.equal(publicFeaturedSlides({ slides: Array.from({ length: FEATURED_SLIDE_LIMIT + 1 },
    (_, i) => ({ id: i + 1, name: 'Sample', image_key: key })) }).length, FEATURED_SLIDE_LIMIT)
})

test('featured image routes allow only canonical, safe positive IDs and lowercase hash keys', () => {
  assert.equal(featuredSlideRouteId('1'), true)
  for (const id of ['01', '0', '-1', '2/3', '1\n', 2, '1000000000000000', '9007199254740992']) assert.equal(featuredSlideRouteId(id), false)
  assert.equal(featuredImageKey(key), true)
  assert.equal(featuredImageKey(key.toUpperCase()), false)
  assert.equal(featuredImageKey(key + '\n'), false)
})

test('featured image validation accepts supported formats and rejects mismatches and large images', () => {
  assert.equal(isFeaturedImage(Uint8Array.from([255, 216, 255]), 'image/jpeg'), true)
  assert.equal(isFeaturedImage(Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]), 'image/png'), true)
  assert.equal(isFeaturedImage(new TextEncoder().encode('RIFF0000WEBP'), 'image/webp'), true)
  assert.equal(isFeaturedImage(new TextEncoder().encode('RIFF0000WEBP'), 'image/svg+xml'), false)
  assert.equal(isFeaturedImage(new TextEncoder().encode('text'), 'image/jpeg'), false)
  const large = new Uint8Array(FEATURED_IMAGE_BYTE_LIMIT + 1)
  large.set([255, 216, 255])
  assert.equal(isFeaturedImage(large, 'image/jpeg'), false)
})
