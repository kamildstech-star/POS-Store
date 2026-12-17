import assert from 'node:assert/strict'
import { test } from 'node:test'
import { catalogFilters, catalogLocation, catalogResultCount } from '../shared/catalog-navigation.mjs'

test('search links preserve a trimmed product name, not a stale category', () => {
  assert.deepEqual(catalogLocation({ q: '  Daal & Rice ', category: 'Pantry' }), {
    path: '/', hash: '#catalog', query: { q: 'Daal & Rice' },
  })
  assert.equal(catalogFilters({ q: 'x'.repeat(101) }).search.length, 100)
})

test('category links preserve the exact POS label and all products resets both filters', () => {
  assert.deepEqual(catalogLocation({ category: 'Dairy & Eggs' }).query, { category: 'Dairy & Eggs' })
  assert.deepEqual(catalogLocation().query, { all: '1' })
  assert.deepEqual(catalogFilters({ q: ['a', 'b'], category: null }), { search: '', category: '' })
  assert.equal(catalogResultCount(1), '1 product')
  assert.equal(catalogResultCount(0), '0 products')
})
