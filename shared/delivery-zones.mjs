const label = value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : ''
export const cityKey = value => label(value).toLowerCase()

/** @typedef {{id:number,city:string,area:string,fee_minor:number,estimate:string|null}} Zone */
/** @typedef {{key:string,name:string,zones:Zone[]}} DeliveryCity */

/** @param {unknown} input @returns {DeliveryCity[]} */
export function groupDeliveryZones(input) {
  const groups = new Map()
  const seen = new Set()
  for (const row of Array.isArray(input) ? input : []) {
    const city = label(row?.city), area = label(row?.area), key = cityKey(city)
    if (!key || !area || !Number.isSafeInteger(row.id) || row.id < 1 || seen.has(row.id)
      || !Number.isSafeInteger(row.fee_minor) || row.fee_minor < 0 || row.active === false) continue
    seen.add(row.id)
    if (!groups.has(key)) groups.set(key, { key, name: city, zones: [] })
    const group = groups.get(key)
    group.zones.push({ id: row.id, city, area, fee_minor: row.fee_minor, estimate: label(row.estimate) || null })
  }
  return [...groups.values()].sort((a,b) => a.name.localeCompare(b.name, 'en-PK'))
    .map(group => ({ ...group, zones: group.zones.sort((a,b) => a.area.localeCompare(b.area, 'en-PK') || a.id - b.id) }))
}

/** @param {DeliveryCity[]} cities @param {string} current @param {number|''} selected */
export function cityForDelivery(cities, current, selected) {
  return cities.find(city => city.zones.some(zone => zone.id === selected))?.key
    ?? (cities.some(city => city.key === current) ? current : cities.length === 1 ? cities[0].key : '')
}
