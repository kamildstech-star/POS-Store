export function useStorefrontName() {
  const { data } = useNuxtData<{ name: string; logo_key: string | null }>('storefront-branding')
  return computed(() => data.value?.name || 'Super Store')
}
