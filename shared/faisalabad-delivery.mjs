export const deliveryCity = 'Faisalabad'
const normal = value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').toLowerCase() : ''
const citywideLabels = new Set(['citywide', 'faisalabad citywide', 'faisalabad'])
export const isFaisalabad = city => normal(city) === 'faisalabad'

// Never map an arbitrary neighborhood or fee to the entire city.
export function fixedFaisalabadZone(zones) {
  const eligible = (Array.isArray(zones) ? zones : []).filter(zone =>
    zone && isFaisalabad(zone.city) && citywideLabels.has(normal(zone.area)) &&
    Number.isSafeInteger(zone.id) && zone.id > 0 && Number.isSafeInteger(zone.fee_minor) && zone.fee_minor >= 0
  )
  return eligible.length === 1 ? eligible[0] : undefined
}
