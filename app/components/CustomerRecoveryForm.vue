<script setup lang="ts">
import { readPasswordResetToken } from '#shared/customer-flow.mjs'
const props = defineProps<{ reset?: boolean }>()
const { customerRequest, setCustomer } = useMarket()
const { data: recoveryConfig, status: recoveryStatus, refresh: refreshRecovery } = useFetch<{ password_reset_enabled: boolean }>(
  '/api/customer/status', { server: false, key: 'storefront-recovery-config' },
)
const passwordResetEnabled = computed(() => recoveryConfig.value?.password_reset_enabled === true)
const email = ref('')
const password = ref('')
const confirmation = ref('')
const resetToken = ref('')
const mounted = ref(false)
const busy = ref(false)
const complete = ref(false)
const error = ref('')
onMounted(() => {
  if (props.reset) {
    resetToken.value = readPasswordResetToken(window.location.hash)
    if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  }
  mounted.value = true
})
async function submit() {
  if (busy.value || complete.value || !passwordResetEnabled.value) return
  error.value = ''
  if (props.reset && !resetToken.value) return
  if (props.reset && password.value !== confirmation.value) {
    error.value = 'The passwords don’t match.'
    return
  }
  busy.value = true
  try {
    if (props.reset) {
      await customerRequest('reset-password', { method: 'POST', body: {
        token: resetToken.value, password: password.value, password_confirmation: confirmation.value,
      } })
      resetToken.value = ''
      setCustomer(null)
    } else {
      await customerRequest('forgot-password', { method: 'POST', body: { email: email.value } })
    }
    complete.value = true
  } catch (err) {
    error.value = customerError(err, 'Could not complete that request. Try again.')
  } finally { password.value = ''; confirmation.value = ''; busy.value = false }
}
</script>

<template>
  <main class="shell market-page auth-page" :aria-busy="busy">
    <NuxtLink class="text-link market-back" to="/sign-in">← Back to Sign In</NuxtLink>
    <div class="auth-split">
      <aside class="auth-story">
        <div><p class="eyebrow">MARKET SELECT</p><p class="auth-story-title">Good food,<br>every day.</p><p>Get back to your cart, delivery details and orders.</p></div>
      </aside>
      <section class="auth-panel market-panel">
        <div><p class="eyebrow">ACCOUNT RECOVERY</p><h1>{{ reset ? 'Reset password' : 'Forgot password?' }}</h1>
          <p class="muted">{{ reset ? 'Choose a new password for your Market Select account.' : 'Enter your customer account email to request a reset link.' }}</p></div>
        <p v-if="!mounted || recoveryStatus === 'idle' || recoveryStatus === 'pending'" role="status">Checking password recovery…</p>
        <template v-else-if="complete">
          <p class="notice" role="status">{{ reset ? 'Your password was updated. Sign in with your new password.' : 'If an account exists for that email, a password reset link will be sent. Check your inbox and spam folder.' }}</p>
          <NuxtLink class="primary" to="/sign-in">Sign In</NuxtLink>
          <button v-if="!reset" type="button" class="text-link" @click="complete = false">Use a different email</button>
        </template>
        <template v-else-if="recoveryStatus === 'error'">
          <p class="notice" role="alert">Account recovery is temporarily unavailable.</p><button class="primary" type="button" @click="refreshRecovery()">Try again</button>
        </template>
        <p v-else-if="!passwordResetEnabled" class="notice" role="alert">Password recovery is unavailable. Please contact the store for help.</p>
        <template v-else-if="reset && !resetToken">
          <p class="notice" role="alert">This reset link is missing or invalid. Reopen the link from your email or request a new one.</p>
          <NuxtLink class="primary" to="/forgot-password">Request a new link</NuxtLink>
        </template>
        <template v-else>
          <p v-if="error" class="notice" role="alert">{{ error }}</p>
          <form class="checkout-form" @submit.prevent="submit">
            <fieldset class="market-fieldset" :disabled="busy">
              <template v-if="reset">
                <label>New password<input v-model="password" type="password" autocomplete="new-password" minlength="12" maxlength="72" aria-describedby="reset-password-hint" required></label>
                <small id="reset-password-hint" class="muted">Use at least 12 characters.</small>
                <label>Confirm new password<input v-model="confirmation" type="password" autocomplete="new-password" minlength="12" maxlength="72" required></label>
              </template>
              <label v-else>Email<input v-model.trim="email" type="email" autocomplete="email" maxlength="254" required></label>
              <button class="primary">{{ busy ? 'Please wait…' : reset ? 'Set new password' : 'Send reset link' }}</button>
            </fieldset>
          </form>
          <NuxtLink v-if="reset" class="text-link" to="/forgot-password">Request a new link</NuxtLink>
        </template>
      </section>
    </div>
  </main>
</template>
