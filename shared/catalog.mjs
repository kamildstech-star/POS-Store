export const demoCatalog = [
  { id: 1, name: 'Basmati Rice', category: 'Pantry', description: 'Aromatic long-grain rice for everyday cooking.', unit: '1 kg pack', price_minor: 52000, image_url: '/images/rice.webp', available: true },
  { id: 2, name: 'Fresh Milk', category: 'Dairy & Eggs', description: 'Fresh whole milk for breakfast, tea and more.', unit: '1 L bottle', price_minor: 26000, image_url: '/images/milk.webp', available: true },
  { id: 3, name: 'Red Apples', category: 'Produce', description: 'Crisp, sweet red apples.', unit: '4-piece pack', price_minor: 34000, image_url: '/images/apples.webp', available: true },
  { id: 4, name: 'Brown Eggs', category: 'Dairy & Eggs', description: 'Six brown eggs for the breakfast table.', unit: '6-piece pack', price_minor: 39000, image_url: '/images/eggs.webp', available: false },
]
export const formatPrice = (minor) => new Intl.NumberFormat('en-PK', {
  minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  maximumFractionDigits: 2,
}).format(minor / 100)

export function filterCatalog(products, query, category) {
  const q = query.trim().toLowerCase()
  return products.filter(p => (!category || p.category === category) && (!q || p.name.toLowerCase().includes(q)))
}

export function cartLines(products, quantities) {
  return products.filter(p => Number.isSafeInteger(quantities[p.id]) && quantities[p.id] > 0)
    .map(p => ({ ...p, quantity: Math.min(99, quantities[p.id]) }))
}

export function updateCart(quantities, product, delta) {
  if (!Number.isSafeInteger(delta) || !delta || (delta > 0 && !product.available)) return quantities
  const quantity = Math.min(99, Math.max(0, (quantities[product.id] || 0) + delta))
  const next = { ...quantities }
  if (quantity > 0) next[product.id] = quantity
  else delete next[product.id]
  return next
}

export function sanitizeCart(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  return Object.fromEntries(Object.entries(raw).filter(([id, n]) => /^[1-9]\d{0,14}$/.test(id) && Number.isSafeInteger(n) && n > 0 && n <= 99).slice(0, 200))
}

// Map an explicit public contract. Never spread upstream records into a client response.
export function publicCatalog(rows) {
  if (!Array.isArray(rows)) throw new TypeError('Invalid catalog shape')
  return rows.map(p => {
    if (!p || !Number.isSafeInteger(p.id) || p.id < 1 || !Number.isSafeInteger(p.price_minor) || p.price_minor < 0 ||
      p.price_minor > 10000000000 || typeof p.name !== 'string' || typeof p.available !== 'boolean') {
      throw new TypeError('Invalid catalog product')
    }
    return {
      id: p.id, name: p.name, price_minor: p.price_minor, available: p.available,
      category: typeof p.category === 'string' ? p.category : 'Other',
      unit: typeof p.unit === 'string' ? p.unit : '',
      description: typeof p.description === 'string' ? p.description : '',
      // Same-origin only, through the dedicated public thumbnail proxy.
      image_url: typeof p.image_url === 'string' && /^\/api\/store\/images\/[1-9][0-9]{0,14}-[a-f0-9]{32}\.jpg$/.test(p.image_url) ? p.image_url : null,
    }
  })
}
