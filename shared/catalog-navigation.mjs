function field(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export function catalogFilters(query = {}) {
  const search = field(query.q, 100)
  return { search, category: search ? '' : (typeof query.category === 'string' ? query.category.slice(0, 200) : '') }
}

export function catalogLocation(filters = {}) {
  const { search, category } = catalogFilters(filters)
  return { path: '/', hash: '#catalog', query: search ? { q: search } : category ? { category } : { all: '1' } }
}

export function catalogResultCount(count) {
  return count + (count === 1 ? ' product' : ' products')
}
