import { ref } from 'vue'

// Install prompt and service-worker update state, shared with PwaPrompts.vue.
// The install prompt is only offered when the browser fires beforeinstallprompt; it is never forced.

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

export const installEvent = ref<InstallEvent | null>(null)
export const needRefresh = ref(false)
let updateSW: ((reload?: boolean) => Promise<void>) | null = null

export async function promptInstall() {
  const e = installEvent.value
  if (!e) return
  installEvent.value = null
  await e.prompt()
  await e.userChoice.catch(() => undefined)
}

export async function applyUpdate() {
  needRefresh.value = false
  await updateSW?.(true)
}

export function dismissUpdate() {
  needRefresh.value = false
}

export async function registerPwa() {
  if (typeof window === 'undefined') return
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    installEvent.value = e as InstallEvent
  })
  window.addEventListener('appinstalled', () => (installEvent.value = null))

  // Only production builds ship a service worker (vite-plugin-pwa virtual module)
  if (!import.meta.env.PROD) return
  try {
    const { registerSW } = await import('virtual:pwa-register')
    updateSW = registerSW({
      onNeedRefresh() {
        needRefresh.value = true
      },
    })
  } catch {
    /* service workers unsupported */
  }
}
