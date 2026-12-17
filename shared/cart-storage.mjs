import { sanitizeCart } from './catalog.mjs'
import { validOrderReference } from './customer-flow.mjs'

export function readCartSnapshot(raw) {
  let parsed
  try { parsed = JSON.parse(raw ?? '{}') } catch {}
  const orders = Array.isArray(parsed?.__orders) ? parsed.__orders.filter(id => validOrderReference(id)).slice(-100) : []
  return { quantities: sanitizeCart(parsed), orders }
}

export function writeCartSnapshot({ quantities, orders }) {
  return JSON.stringify({ ...quantities, __orders: orders })
}

// Two tabs can both recover the same successful COD attempt. Consume its lines once.
export function applyOrderToCart(snapshot, order) {
  if (!validOrderReference(order.reference) || snapshot.orders.includes(order.reference)) return snapshot
  const quantities = { ...snapshot.quantities }
  for (const line of order.lines) {
    const left = (quantities[line.product_id] || 0) - line.quantity
    if (left > 0) quantities[line.product_id] = left
    else delete quantities[line.product_id]
  }
  return { quantities, orders: [...snapshot.orders, order.reference].slice(-100) }
}
