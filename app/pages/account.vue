<script setup lang="ts">
import type { DeliveryAddress, Customer } from '~/composables/useMarket'
const { customer, customerRequest, setCustomer } = useMarket()
const router = useRouter()
const busy = ref(false)
const message = ref('')
const failed = ref(false)
useSeoMeta({ title: 'Account', robots: 'noindex' })
async function save(address: DeliveryAddress) {
  if (busy.value) return
  busy.value = true
  failed.value = false
  message.value = ''
  try {
    const data = await customerRequest<{ customer: Customer }>('address', { method: 'PUT', body: address })
    setCustomer(data.customer)
    message.value = 'Delivery address saved.'
  } catch (error) { failed.value = true; message.value = customerError(error) }
  finally { busy.value = false }
}
async function signOut() {
  if (busy.value) return
  busy.value = true
  failed.value = false
  message.value = ''
  try {
    await customerRequest('logout', { method: 'POST', body: {} })
    setCustomer(null)
    await router.replace('/')
  } catch (error) { failed.value = true; message.value = customerError(error) }
  finally { busy.value = false }
}
</script>
<template>
  <main class="shell market-page">
    <header class="market-title"><p class="eyebrow">MARKET SELECT</p><h1>Your account</h1></header>
    <CustomerGate>
      <div class="market-columns account-columns">
        <aside class="market-panel profile-card">
          <p class="eyebrow">ACCOUNT DETAILS</p><h2>{{ customer?.name }}</h2><p class="muted">{{ customer?.email }}</p>
          <NuxtLink class="primary" to="/my-orders">My Orders</NuxtLink>
          <NuxtLink class="text-link" to="/wishlist">Wishlist</NuxtLink>
          <button type="button" class="text-link" :disabled="busy" @click="signOut">Sign out</button>
        </aside>
        <section class="market-panel address-card">
          <h2>Delivery address</h2><p class="muted">Save it once to fill your next checkout faster.</p>
          <p v-if="message" class="notice" :role="failed ? 'alert' : 'status'">{{ message }}</p>
          <DeliveryAddressForm :busy="busy" submit-label="Save address" @save="save" />
        </section>
      </div>
    </CustomerGate>
  </main>
</template>
