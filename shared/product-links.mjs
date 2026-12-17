// A public catalog ID stays valid if the product name or category changes.
export const productPath = id => '/products/' + id

export function productId(param) {
  if (typeof param !== 'string' || !/^[1-9][0-9]{0,15}$/.test(param)) return null
  const id = Number(param)
  return Number.isSafeInteger(id) ? id : null
}
