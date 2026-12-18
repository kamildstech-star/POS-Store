import test from 'node:test'
import assert from 'node:assert/strict'
import { cityForDelivery, groupDeliveryZones } from '../shared/delivery-zones.mjs'

const zones = [
  { id:2, city:' Faisalabad ', area:'AL-Najaf', fee_minor:3000 },
  { id:1, city:'FAISALABAD', area:'AL-Najaf Colony', fee_minor:2000 },
  { id:3, city:'Lahore', area:'Central', fee_minor:0 },
  { id:4, city:'Karachi', area:'Archived', fee_minor:1000, active:false },
  { id:5, city:'Invalid', area:'No fee', fee_minor:-1 },
]
test('groups only usable merchant zones by city without inventing nationwide coverage or changing fees', () => {
  const cities = groupDeliveryZones(zones)
  assert.deepEqual(cities.map(({key}) => key), ['faisalabad','lahore'])
  assert.deepEqual(cities[0].zones.map(zone => [zone.id, zone.fee_minor]), [[2,3000],[1,2000]])
  assert.equal(cities[1].zones[0].fee_minor,0)
  assert.deepEqual(groupDeliveryZones(null),[])
})
test('preselects the lone city without choosing an area; saved areas match by exact active ID', () => {
  const cities = groupDeliveryZones(zones)
  assert.equal(cityForDelivery(cities.slice(0,1),'',''),'faisalabad')
  assert.equal(cityForDelivery(cities,'',''),'')
  assert.equal(cityForDelivery(cities,'lahore',1),'faisalabad')
  assert.equal(cityForDelivery(cities,'lahore',''),'lahore')
  assert.equal(cityForDelivery(cities,'',4),'')
})
