import { createApp } from 'vue'
import { VueQueryPlugin } from '@tanstack/vue-query'
import { addCollection } from '@iconify/vue'
import icons from './assets/icons.json'
import '@fontsource-variable/inter'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css'
import './assets/styles/main.scss'
import App from './App.vue'
import router from './app/router'
import { queryClient } from './app/queryClient'
import { globalPlugins } from './plugins'
import { registerPwa } from './app/pwa'
import { authService } from './services/api'
import { useAuthStore } from './store/auth'

// Icons ship with the app (scripts/build-icons.mjs): they render offline and no request goes to
// the public Iconify API
addCollection(icons)

const app = createApp(App)

// PrimeVue, i18n, toast and Pinia (with $router on every store)
globalPlugins(app)
app.use(VueQueryPlugin, { queryClient })
app.use(router)

// Session events from supabase-js (other tabs, token refresh failures, recovery links)
const auth = useAuthStore()
authService.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT' && auth.isAuthenticated) {
    auth.clearClientState()
    router.push({ name: 'login' })
  }
  if (event === 'PASSWORD_RECOVERY') router.push({ name: 'resetPassword' })
  if (event === 'TOKEN_REFRESHED' && !session) auth.clearClientState()
})

app.mount('#app')
registerPwa()
