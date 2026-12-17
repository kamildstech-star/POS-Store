import assert from 'node:assert/strict'
import { test } from 'node:test'
import { browseInput, itemIds, catalogResponse, demoCatalogResponse } from '../shared/catalog-api.mjs'
import { demoCatalog } from '../shared/catalog.mjs'

test('home preview and paged browse have bounded sizes and URL filters', () => {
  assert.equal(browseInput({}).limit, 6)
  assert.deepEqual(browseInput({ q: '  10% Rice  ', category: 'Dairy & Eggs', page: '2' }), {
    view: 'browse', q: '10% Rice', category: '', page: 2, limit: 24,
  })
  assert.equal(browseInput({ all: '1', page: '10001' }).page, 1)
  assert.equal(browseInput({ page: ['2'] }).page, 1)
})
test('cart lookup scope is explicit and connected mode rejects an old unpaged payload', () => {
  assert.equal(itemIds('42,9,42'), '42,9')
  assert.equal(itemIds('42,0'), '')
  assert.equal(itemIds(Array.from({length:201}, (_, i) => i + 1).join(',')), '')
  const input = {view:'items',ids:'42'}
  assert.throws(() => catalogResponse({products:[]}, input), /Paged catalog/)
  assert.deepEqual(catalogResponse({view:'items',products:[]}, input), {...input,products:[]})
})
test('demo search and item lookup use the same bounded response shapes', () => {
  assert.equal(demoCatalogResponse(demoCatalog, browseInput({q:'basmati'})).total, 1)
  assert.deepEqual(demoCatalogResponse(demoCatalog,{view:'items',ids:'2,42'}).products.map(p => p.id),[2])
})
