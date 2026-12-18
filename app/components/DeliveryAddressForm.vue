<script setup lang="ts">
import type { DeliveryAddress } from '~/composables/useMarket'
const props = defineProps<{ busy: boolean; submitLabel: string; disabled?: boolean; newAddress?: boolean }>()
const emit = defineEmits<{ save: [DeliveryAddress]; edit: [] }>()
const zoneId = defineModel<number | ''>('zoneId', { default: '' })
const { customer, deliveryZones, deliveryLoading, deliveryError, refreshDelivery } = useMarket()
const address = reactive({ recipient: '', phone: '', address_line: '' })
const zone = computed(() => deliveryZones.value.find(item => item.id === zoneId.value))
watch(() => props.newAddress ? customer.value?.id : customer.value, () => {
  const value = customer.value
  const saved = props.newAddress ? null : value?.address
  Object.assign(address, {
    recipient: saved?.recipient ?? value?.name ?? '',
    phone: saved?.phone ?? '',
    address_line: saved?.address_line ?? '',
  })
  zoneId.value = saved?.zone_id ?? ''
}, { immediate: true })
onMounted(() => { void refreshDelivery() })
function submit() {
  if (zone.value && !props.busy && !props.disabled && !deliveryLoading.value && !deliveryError.value) {
    emit('save', { ...address, zone_id: zone.value.id })
  }
}
</script>
<template>
  <form class="checkout-form" @submit.prevent="submit" @input="emit('edit')">
    <fieldset class="market-fieldset" :disabled="busy">
      <DeliveryZonePicker v-model="zoneId" @update:model-value="emit('edit')" />
      <label>Recipient<input v-model.trim="address.recipient" autocomplete="shipping name" maxlength="120" required></label>
      <label>Phone<input v-model.trim="address.phone" type="tel" autocomplete="shipping tel" maxlength="24" required></label>
      <label>Street address<textarea v-model.trim="address.address_line" autocomplete="shipping street-address" maxlength="250" rows="3" placeholder="House, street, neighborhood and landmark" required /></label>
      <p v-if="deliveryLoading" class="muted" role="status">Checking delivery fee…</p>
      <p v-else-if="deliveryError" class="notice" role="alert">Could not verify delivery right now.</p>
      <p v-else-if="zone" class="muted">Delivery {{ orderMoney(zone.fee_minor) }}<template v-if="zone.estimate"> · {{ zone.estimate }}</template></p>
      <p v-else-if="!deliveryZones.length" class="notice">No delivery areas are available right now.</p>
      <p v-else-if="zoneId" class="notice">Your saved area is no longer available. Choose another area.</p>
      <slot />
      <button class="primary" :disabled="disabled || !zone || deliveryLoading || deliveryError">{{ busy ? 'Please wait…' : submitLabel }}</button>
    </fieldset>
  </form>
</template>
