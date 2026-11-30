// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui'],
  ssr: false, // the map is a pure canvas app; static SPA output suits GitHub Pages
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  colorMode: { preference: 'dark', fallback: 'dark' },
  app: {
    // GitHub Pages serves project sites from /<repo>/; the workflow sets NUXT_APP_BASE_URL.
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
    head: {
      title: 'saciv · South Africa as a strategy map',
      htmlAttrs: { lang: 'en-ZA' },
      meta: [
        { name: 'viewport', content: 'width=device-width,initial-scale=1,viewport-fit=cover' },
        { name: 'description', content: 'South Africa drawn as a Civilization-style hex map: provinces, cities, resources and landmarks.' },
        { name: 'theme-color', content: '#0b1522' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: 'favicon.svg' }],
    },
  },
  icon: {
    // Static hosting has no icon server, so every icon is bundled into the client.
    serverBundle: 'local',
    clientBundle: {
      scan: true,
      // lens icons live in app/lib/world.ts, which the scanner does not read
      icons: ['lucide:mountain', 'lucide:map', 'lucide:users', 'lucide:banknote', 'lucide:briefcase'],
    },
  },
  // Fonts are self-hosted from @fontsource (see main.css), so @nuxt/fonts makes no remote requests.
  fonts: {
    providers: { google: false, googleicons: false, bunny: false, fontshare: false, fontsource: false, adobe: false },
  },
  compatibilityDate: '2025-07-15',
})
