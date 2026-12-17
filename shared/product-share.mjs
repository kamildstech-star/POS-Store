import { productPath } from './product-links.mjs'

export function productShare(origin, base, product) {
  let url
  try { url = new URL(origin) } catch { return }
  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash || !product) return
  const root = /^\/(?!\/)[\w\-/]*\/$/.test(base) ? base.slice(0, -1) : ''
  const path = product.image_url
  const image = typeof path === 'string' && (/^\/api\/store\/images\/[1-9][0-9]{0,14}-[a-f0-9]{32}\.jpg$/.test(path) || /^\/images\/[\w-]+\.webp$/.test(path))
    ? path : '/images/faisalabad-essentials.webp'
  return {
    url: url.origin + root + productPath(product.id),
    image: url.origin + root + image,
    title: product.name + ' | Super Store',
    description: product.description?.trim() || 'Shop ' + product.name + ' at Super Store.',
  }
}
