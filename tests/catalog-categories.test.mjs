import test from 'node:test'
import assert from 'node:assert/strict'
import { filterCatalog } from '../shared/catalog.mjs'
import { catalogCategoryGroups, catalogCategoryIllustration } from '../shared/catalog-categories.mjs'

test('groups use exact published POS category names and count, including listed stockouts', () => {
  const products = [{ id: 11, category: 'Daily Pantry', name: 'Rice', available: true },
    { id: 12, category: 'Cold Drinks', name: 'Cola', available: false },
    { id: 13, category: 'Daily Pantry', name: 'Daal', available: true }]
  const groups = catalogCategoryGroups(products)
  assert.deepEqual(groups.map(({name,products}) => [name, products.length]), [['Daily Pantry',2],['Cold Drinks',1]])
  for (const group of groups) assert.deepEqual(filterCatalog(products,'',group.name), group.products)
  assert.deepEqual(catalogCategoryGroups([{...products[0],category:'Staples'}, products[2]]).map(x=>x.name), ['Staples','Daily Pantry'])
  assert.deepEqual(catalogCategoryGroups([]),[])
})
test('illustration fallback never invents a category and cannot read object properties', () => {
  assert.equal(catalogCategoryIllustration(' Cold Drinks '),'department-drinks.webp')
  assert.equal(catalogCategoryIllustration('POS Custom'),'store-aisle.webp')
  assert.equal(catalogCategoryIllustration('constructor'),'store-aisle.webp')
  assert.equal(catalogCategoryGroups([{ category:'   ' }]).length,0)
})
