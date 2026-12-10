import { test } from 'node:test'
import assert from 'node:assert/strict'
import { demoCatalog, filterCatalog, cartLines, updateCart, sanitizeCart, publicCatalog, formatPrice } from '../shared/catalog.mjs'

test('search matches name and combines with category', () => {
  assert.deepEqual(filterCatalog(demoCatalog, ' APP ', 'Produce').map(p => p.id), [3])
  assert.deepEqual(filterCatalog(demoCatalog, 'app', 'Pantry'), [])
})
test('out-of-stock product cannot be added; available product can be removed', () => {
  assert.deepEqual(updateCart({}, demoCatalog[3], 1), {})
  const added = updateCart({}, demoCatalog[0], 2)
  assert.deepEqual(cartLines(demoCatalog, added).map(p => p.price_minor * p.quantity), [104000])
  assert.deepEqual(updateCart(added, demoCatalog[0], -2), {})
})
test('cart storage accepts only valid IDs and quantities', () => {
  assert.deepEqual(sanitizeCart({ 1: 2, 2: -1, 3: 1.5, 4: 100, 5: '2', bad: 1 }), { 1: 2 })
})
test('public records omit internal stock, SKUs and unsafe image paths', () => {
  const [row] = publicCatalog([{ ...demoCatalog[0], internal_code: '3001', stock_milli: 3000, image_url: '//elsewhere.test/p.png' }])
  assert.deepEqual(Object.keys(row).sort(), ['available','category','description','id','image_url','name','price_minor','unit'])
  assert.equal(row.image_url, null)
  assert.throws(() => publicCatalog([{ ...demoCatalog[0], price_minor: -1 }]))
})
test('whole rupees and paisa display consistently', () => {
  assert.equal(formatPrice(104000), '1,040')
  assert.equal(formatPrice(26050), '260.50')
})
