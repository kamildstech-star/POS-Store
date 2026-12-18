<script setup lang="ts">
import { cityForDelivery } from '#shared/delivery-zones.mjs'

const selected = defineModel<number | ''>({ default: '' })
const { deliveryCities } = useMarket()
const city = ref('')
watch([deliveryCities, selected], ([cities, zoneId]) => {
  city.value = cityForDelivery(cities, city.value, zoneId)
}, { immediate: true })

const areas = computed(() => deliveryCities.value.find(group => group.key === city.value)?.zones ?? [])
const area = computed({
  get: () => areas.value.some(zone => zone.id === selected.value) ? selected.value : '',
  set: value => { selected.value = value },
})
function changeCity() { selected.value = '' }
</script>

<template>
  <label>Delivery city
    <select v-model="city" required @change="changeCity">
      <option value="" disabled>Choose your city</option>
      <option v-for="group in deliveryCities" :key="group.key" :value="group.key">{{ group.name }}</option>
    </select>
  </label>
  <label>Delivery area
    <select v-model="area" required :disabled="!areas.length">
      <option value="" disabled>Choose your area</option>
      <option v-for="zone in areas" :key="zone.id" :value="zone.id">{{ zone.area }}</option>
    </select>
  </label>
</template>
