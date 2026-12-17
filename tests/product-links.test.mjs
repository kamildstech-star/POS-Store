import assert from 'node:assert/strict'
import { test } from 'node:test'
import { productId, productPath } from '../shared/product-links.mjs'

test('product links use stable public IDs and reject ambiguous or out-of-range parameters', () => {
  assert.equal(productPath(42), '/products/42')
  assert.equal(productId('42'), 42)
  assert.equal(productId(String(Number.MAX_SAFE_INTEGER)), Number.MAX_SAFE_INTEGER)
  for (const param of ['0', '042', '1e2', '1.1', '-4', ' 42', '9007199254740992', ['42'], undefined]) {
    assert.equal(productId(param), null, String(param))
  }
})
