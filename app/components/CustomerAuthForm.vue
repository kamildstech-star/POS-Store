<script setup lang="ts">
import { customerDestination } from '#shared/customer-flow.mjs'
import type { Customer } from '~/composables/useMarket'
const props = defineProps<{ registration?: boolean }>()
const { customerState, customerRequest, setCustomer, checkSession } = useMarket()
const route = useRoute()
const router = useRouter()
const nextPage = computed(() => customerDestination(route.query.next))
const form = reactive({ name: '', email: '', password: '' })
const busy = ref(false)
const message = ref('')
async function submit() {
  if (busy.value || customerState.value !== 'guest') return
  busy.value = true
  message.value = ''
  try {
    const result = await customerRequest<{ customer: Customer }>(props.registration ? 'register' : 'login', {
      method: 'POST', body: { ...(props.registration ? { name: form.name } : {}), email: form.email, password: form.password },
    })
    setCustomer(result.customer)
    await router.replace(nextPage.value)
  } catch (error) {
    message.value = customerError(error, 'Sign-in could not be completed. Try again.')
  } finally { form.password = ''; busy.value = false }
}
</script>
<template>
  <main class="shell market-page auth-page" :aria-busy="busy">
    <NuxtLink class="text-link market-back" to="/">← Back to shop</NuxtLink>
    <div class="auth-split">
      <aside class="auth-story">
        <div><p class="eyebrow">MARKET SELECT</p><p class="auth-story-title">Good food,<br>every day.</p><p>Save your delivery details and keep your grocery orders in one place.</p></div>
      </aside>
      <section class="market-panel auth-panel">
        <div><p class="eyebrow">CUSTOMER ACCOUNT</p><h1>{{ registration ? 'Create your account' : 'Sign in' }}</h1>
          <p class="muted">{{ registration ? 'A few details and you’re ready to shop.' : 'Welcome back to Market Select.' }}</p></div>
        <p v-if="customerState === 'loading'" role="status">Checking your account…</p>
        <template v-else-if="customerState === 'disabled'"><p class="notice">Customer accounts aren’t enabled in this preview.</p><NuxtLink v-if="!registration" class="text-link" to="/forgot-password">Forgot password?</NuxtLink> <NuxtLink class="text-link" to="/">Continue browsing</NuxtLink></template>
        <template v-else-if="customerState === 'unavailable'"><p class="notice" role="alert">The account service is temporarily unavailable.</p><button class="primary" type="button" @click="checkSession">Try again</button></template>
        <template v-else-if="customerState === 'authenticated'"><p>You’re signed in.</p><NuxtLink class="primary" :to="nextPage">Continue</NuxtLink></template>
        <template v-else>
          <p v-if="message" class="notice" role="alert">{{ message }}</p>
          <form class="checkout-form" @submit.prevent="submit">
            <label v-if="registration">Name<input v-model.trim="form.name" autocomplete="name" maxlength="120" required></label>
            <label>Email<input v-model.trim="form.email" type="email" autocomplete="username" maxlength="254" required></label>
            <label>Password<input v-model="form.password" type="password" :autocomplete="registration ? 'new-password' : 'current-password'" :minlength="registration ? 12 : 1" maxlength="72" required :aria-describedby="registration ? 'password-hint' : undefined"></label>
            <small v-if="registration" id="password-hint" class="muted">Use at least 12 characters.</small>
            <NuxtLink v-else class="text-link" to="/forgot-password">Forgot password?</NuxtLink>
            <button class="primary" :disabled="busy">{{ busy ? 'Please wait…' : registration ? 'Sign Up' : 'Sign In' }}</button>
          </form>
          <p class="muted">{{ registration ? 'Already have an account?' : 'New to Market Select?' }}
            <NuxtLink class="text-link" :to="{path: registration ? '/sign-in' : '/sign-up', query: {next: nextPage}}">{{ registration ? 'Sign In' : 'Sign Up' }}</NuxtLink>
          </p>
        </template>
      </section>
    </div>
  </main>
</template>
