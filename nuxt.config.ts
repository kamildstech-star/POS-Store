export default defineNuxtConfig({
  compatibilityDate: '2026-08-01',
  devtools: { enabled: false },
  runtimeConfig: {
    storefrontDemo: true,
    posApiBase: 'http://127.0.0.1:8000',
    public: { storeOrigin: '' },
  },
  devServer: { port: 3000 },
  routeRules: {
    '/forgot-password': { headers: { 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' } },
    '/reset-password': { headers: { 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' } },
  },
  nitro: {
    // Bundle this local module rather than emitting a path from .nuxt/dev.
    externals: { inline: [/[\/\\]shared[\/\\]catalog\.mjs$/] },
  },
  app: { head: { htmlAttrs: { lang: 'en-PK' }, meta: [{ name: 'theme-color', content: '#26743f' }] } },
})
