// The public catalog already restricts these rows to products published online.
// Keep the exact POS label as the key so the tile and search filter cannot disagree.
export function catalogCategoryGroups(products) {
  const groups = new Map()
  for (const product of products) {
    const name = product?.category
    if (typeof name !== 'string' || !name.trim()) continue
    if (!groups.has(name)) groups.set(name, { name, products: [] })
    groups.get(name).products.push(product)
  }
  return [...groups.values()]
}

const illustrations = new Map([
  ['pantry', 'pantry'], ['pantry staples', 'pantry'],
  ['drinks', 'drinks'], ['cold drinks', 'drinks'], ['beverages', 'drinks'],
  ['personal care', 'care'], ['toiletries', 'care'],
  ['stationery', 'stationery'], ['school supplies', 'stationery'],
  ['household', 'household'], ['home essentials', 'household'],
])
// Illustrations decorate categories only; they never create or rename a category.
export function catalogCategoryIllustration(name) {
  const artwork = illustrations.get(name.trim().toLowerCase())
  return artwork ? 'department-' + artwork + '.webp' : 'store-aisle.webp'
}
