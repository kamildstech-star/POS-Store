export default defineNuxtConfig({
  compatibilityDate: '2026-08-01',
  devtools: { enabled: false },
  runtimeConfig: {
    storefrontDemo: true,
    posApiBase: 'http://127.0.0.1:8000',
  },
  devServer: { port: 3000 },
  nitro: {
    // Bundle this local module rather than emitting a path from .nuxt/dev.
    externals: { inline: [/[\/\\]shared[\/\\]catalog\.mjs$/] },
  },
  app: { head: { htmlAttrs: { lang: 'en-PK' }, meta: [{ name: 'theme-color', content: '#4e1b34' }] } },
})
