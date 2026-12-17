import { catalogFilters } from './catalog-navigation.mjs'
import { filterCatalog, publicCatalog } from './catalog.mjs'
import { catalogCategoryGroups } from './catalog-categories.mjs'

export function catalogPage(value) {
  return typeof value === 'string' && /^[1-9][0-9]{0,3}$|^10000$/.test(value) ? Number(value) : 1
}

export function browseInput(query) {
  const { search, category } = catalogFilters(query)
  const expanded = Boolean(search || category || query.all === '1' || catalogPage(query.page) > 1)
  return { view: 'browse', q: search, category, page: catalogPage(query.page), limit: expanded ? 24 : 6 }
}

export function itemIds(value) {
  if (typeof value !== 'string' || !/^[1-9][0-9]{0,14}(?:,[1-9][0-9]{0,14}){0,199}$/.test(value)) return ''
  return [...new Set(value.split(','))].join(',')
}

export function catalogResponse(data, input) {
  if (data?.view !== input.view) throw new Error('Paged catalog API is unavailable')
  const products = publicCatalog(data.products)
  if (input.view === 'items') return { view: 'items', ids: input.ids, products }
  const { total, pages, page, categories } = data
  if (!Number.isSafeInteger(total) || total < 0 || !Number.isSafeInteger(pages) || pages < 1 || pages > 10000 ||
      page !== input.page || products.length > input.limit || !Array.isArray(categories) ||
      !categories.every(c => c && typeof c.name === 'string' && Number.isSafeInteger(c.count) && c.count > 0)) {
    throw new Error('Invalid paged catalog response')
  }
  return { view: 'browse', page, total, pages, products, categories }
}

export function demoCatalogResponse(products, input) {
  if (input.view === 'items') {
    const ids = new Set(input.ids.split(','))
    return { view: 'items', ids: input.ids, products: products.filter(p => ids.has(String(p.id))) }
  }
  const visible = filterCatalog(products, input.q, input.category)
  return {
    view: 'browse', page: input.page, total: visible.length, pages: Math.max(1, Math.ceil(visible.length / input.limit)),
    products: visible.slice((input.page - 1) * input.limit, input.page * input.limit),
    categories: catalogCategoryGroups(products).map(c => ({ name: c.name, count: c.products.length })),
  }
}
