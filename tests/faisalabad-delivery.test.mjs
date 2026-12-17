import test from 'node:test'
import assert from 'node:assert/strict'
import { fixedFaisalabadZone, isFaisalabad } from '../shared/faisalabad-delivery.mjs'
const zone = (id, area, city='Faisalabad', fee_minor=7500) => ({ id, city, area, fee_minor })
test('selects only the unique configured Faisalabad citywide zone', () => {
  const selected = zone(2,' Citywide ',' FAISALABAD ')
  assert.equal(fixedFaisalabadZone([zone(1,'Madina Town'),selected,zone(3,'Citywide','Lahore')]),selected)
  assert.equal(fixedFaisalabadZone([zone(4,'Faisalabad','Faisalabad',0)]).fee_minor,0)
  assert.equal(isFaisalabad(' Lahore '),false)
})
test('missing, duplicate or malformed citywide data cannot use another fee', () => {
  for (const zones of [null, [], [zone(1,'Madina Town')], [zone(2,'Citywide','Lahore')], [zone(3,'Citywide'), zone(4,'Faisalabad citywide')], [zone(6,'Citywide','Faisalabad',-1)]]) {
    assert.equal(fixedFaisalabadZone(zones),undefined)
  }
})
