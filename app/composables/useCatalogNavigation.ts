import { catalogFilters } from '#shared/catalog-navigation.mjs'

export function useCatalogNavigation() {
  const route = useRoute()
  const filters = computed(() => catalogFilters(route.path === '/' ? route.query : {}))
  return {
    search: computed(() => filters.value.search),
    requestedCategory: computed(() => filters.value.category),
    catalogOpen: computed(() => route.path === '/' && route.query.all === '1'),
  }
}
