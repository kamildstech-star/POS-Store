import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readCartSnapshot, writeCartSnapshot, applyOrderToCart } from '../shared/cart-storage.mjs'

test('Cart accepts previous quantity-only snapshots and ignores corrupt data', () => {
  assert.deepEqual(readCartSnapshot('{"17":2,"18":101,"__orders":["invalid"]}'), { quantities: {17:2}, orders: [] })
  assert.deepEqual(readCartSnapshot('{invalid'), { quantities: {}, orders: [] })
})
test('recovering the same COD order from two tabs does not deduct the cart twice', () => {
  const order = { reference: '1'.repeat(8)+'-1111-4111-8111-'+'1'.repeat(12), lines: [{product_id:17,quantity:2}] }
  const snapshot = readCartSnapshot('{"17":5,"18":1}')
  const after = applyOrderToCart(snapshot, order)
  assert.deepEqual(after.quantities, {17:3,18:1})
  const otherTab = readCartSnapshot(writeCartSnapshot(after))
  assert.deepEqual(applyOrderToCart(otherTab, order), after)
  assert.deepEqual(snapshot.quantities, {17:5,18:1})
})
