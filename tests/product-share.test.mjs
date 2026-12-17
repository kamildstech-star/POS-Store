import assert from 'node:assert/strict'
import { test } from 'node:test'
import { productShare } from '../shared/product-share.mjs'

const item = { id: 17, name: 'Coke 500 mL', description: 'Cold drink', image_url: '/api/store/images/17-' + 'a'.repeat(32) + '.jpg' }
test('product metadata uses the configured public host and published photo', () => {
  const share = productShare('https://store.example.test', '/shop/', item)
  assert.equal(share.url, 'https://store.example.test/shop/products/17')
  assert.equal(share.image, 'https://store.example.test/shop' + item.image_url)
  assert.equal(share.title, 'Coke 500 mL | Super Store')
})
test('missing/invalid photo falls back locally and invalid origins emit no metadata', () => {
  const share = productShare('https://store.example.test', '/', { ...item, image_url:'//offsite.example.test/1.jpg' })
  assert.equal(share.image, 'https://store.example.test/images/faisalabad-essentials.webp')
  for (const origin of ['', 'http://example.test', 'https://example.test/path', 'https://name:secret@example.test']) {
    assert.equal(productShare(origin, '/', item), undefined)
  }
})
