<script setup lang="ts">
import type { Address } from '~/composables/useMarket'
defineProps<{ busy: boolean; submitLabel: string; disabled?: boolean }>()
const emit = defineEmits<{ save: [Address]; edit: [] }>()
const { customer, city } = useMarket()
const address = reactive<Address>({ recipient: '', phone: '', address_line: '', city: '' })
watch(customer, value => {
  Object.assign(address, value?.address ?? { recipient: value?.name ?? '', phone: '', address_line: '', city: city.value })
  // An address from a prior delivery zone needs review before the next order.
  if (address.city !== city.value) address.city = city.value
}, { immediate: true })
</script>
<template>
  <form class="checkout-form" @submit.prevent="emit('save', { ...address })" @input="emit('edit')">
    <fieldset class="market-fieldset" :disabled="busy">
      <label>Recipient<input v-model.trim="address.recipient" autocomplete="shipping name" maxlength="120" required></label>
      <label>Phone<input v-model.trim="address.phone" type="tel" autocomplete="shipping tel" maxlength="24" required></label>
      <label>Street address<textarea v-model.trim="address.address_line" autocomplete="shipping street-address" maxlength="250" rows="3" required /></label>
      <label>City<select v-model="address.city" required><option :value="city">{{ city }}</option></select></label>
      <button class="primary" :disabled="disabled || !city">{{ busy ? 'Please wait…' : submitLabel }}</button>
    </fieldset>
  </form>
</template>
