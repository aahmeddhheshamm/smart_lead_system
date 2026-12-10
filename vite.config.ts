import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { PrimeVueResolver } from '@primevue/auto-import-resolver'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    // PrimeVue components (Dialog, Select, DatePicker, ...) are auto-imported
    Components({ resolvers: [PrimeVueResolver()], dts: 'components.d.ts' }),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        id: '/',
        name: 'Smart Lead CRM',
        short_name: 'Smart Lead',
        description: 'Real-estate lead management for Egyptian agencies — never lose a buyer to a missed follow-up.',
        lang: 'en',
        dir: 'auto',
        start_url: '/dashboard',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#2563EB',
        background_color: '#F8FAFC',
        categories: ['business', 'productivity'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache only the built app shell and static assets. Supabase (API, auth, functions) is
        // never matched by a runtime cache, so lead, task, note and customer data is never stored
        // in the service-worker cache.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/(rest|auth|functions|storage|realtime)\//],
        runtimeCaching: [],
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  // Pre-bundle dependencies that are only reached from lazy routes. Otherwise Vite discovers them
  // mid-session, re-optimizes and can load a second copy of Vue (broken dialogs until reload).
  optimizeDeps: {
    include: [
      'primevue/dialog',
      'primevue/multiselect',
      'primevue/tooltip',
      '@headlessui/vue',
      'vuedraggable',
      'vee-validate',
      'yup',
      '@iconify/vue',
      'vue3-toastify',
    ],
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('primevue') || id.includes('@primeuix')) return 'primevue'
            if (id.includes('@supabase')) return 'supabase'
            if (id.includes('@fontsource')) return 'fonts'
            return 'vendor'
          }
        },
      },
    },
  },
})
