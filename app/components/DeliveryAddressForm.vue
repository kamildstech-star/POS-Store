<script setup lang="ts">
import type { DeliveryAddress } from '~/composables/useMarket'
import { deliveryCity, isFaisalabad } from '#shared/faisalabad-delivery.mjs'
const props = defineProps<{ busy: boolean; submitLabel: string; disabled?: boolean; fixedCity?: boolean }>()
const emit = defineEmits<{ save: [DeliveryAddress]; edit: [] }>()
const { customer, fixedZone, deliveryZones, deliveryLoading, deliveryError, refreshDelivery } = useMarket()
const address = reactive({ recipient: '', phone: '', address_line: '', zone_id: '' as number | '' })
const zone = computed(() => props.fixedCity ? fixedZone.value : deliveryZones.value.find(item => item.id === address.zone_id))
watch(customer, value => {
  const saved = value?.address
  Object.assign(address, {
    recipient: saved?.recipient ?? value?.name ?? '',
    phone: saved?.phone ?? '',
    // An address saved in a different city is not a Faisalabad address.
    address_line: !props.fixedCity || isFaisalabad(saved?.city) ? saved?.address_line ?? '' : '',
    zone_id: saved?.zone_id ?? '',
  })
}, { immediate: true })
onMounted(() => { void refreshDelivery() })
function submit() {
  if (zone.value && !deliveryLoading.value && !deliveryError.value) {
    emit('save', { ...address, zone_id: zone.value.id })
  }
}
</script>
<template>
  <form class="checkout-form" @submit.prevent="submit" @input="emit('edit')">
    <fieldset class="market-fieldset" :disabled="busy">
      <label>Recipient<input v-model.trim="address.recipient" autocomplete="shipping name" maxlength="120" required></label>
      <label>Phone<input v-model.trim="address.phone" type="tel" autocomplete="shipping tel" maxlength="24" required></label>
      <label>Street address<textarea v-model.trim="address.address_line" autocomplete="shipping street-address" maxlength="250" rows="3" placeholder="House, street, neighborhood and landmark" required /></label>
      <div v-if="fixedCity"><strong>City</strong><p class="muted">{{ deliveryCity }}</p></div>
      <label v-else>Delivery area<select v-model="address.zone_id" required @change="emit('edit')">
        <option disabled value="">Choose your area</option>
        <option v-for="z in deliveryZones" :key="z.id" :value="z.id">{{ z.area }}, {{ z.city }}</option>
      </select></label>
      <p v-if="deliveryLoading" class="muted" role="status">Checking delivery fee…</p>
      <p v-else-if="deliveryError" class="notice" role="alert">Could not verify delivery right now.</p>
      <p v-else-if="zone" class="muted">Delivery {{ orderMoney(zone.fee_minor) }}<template v-if="zone.estimate"> · {{ zone.estimate }}</template></p>
      <p v-else-if="fixedCity" class="notice">Faisalabad delivery is not available right now.</p>
      <p v-else-if="!deliveryZones.length" class="notice">No delivery areas are available right now.</p>
      <p v-else-if="address.zone_id" class="notice">Your saved area is no longer available. Choose another area.</p>
      <button class="primary" :disabled="disabled || !zone || deliveryLoading || deliveryError">{{ busy ? 'Please wait…' : submitLabel }}</button>
    </fieldset>
  </form>
</template>
