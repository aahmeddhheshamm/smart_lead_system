import {type App, markRaw} from 'vue'
import ToastPlugin from './toast';

import PrimeVue from 'primevue/config'
import Tooltip from 'primevue/tooltip'
import { createPinia } from 'pinia'

import Aura from '@primevue/themes/aura'
import { definePreset } from '@primevue/themes'
import i18n from '@/plugins/i18n'
import router from "@/app/router";

// Aura re-tinted to the design tokens (frontend spec §3) so PrimeVue internals match
const SmartLeadPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#EFF6FF',
      100: '#DBEAFE',
      200: '#BFDBFE',
      300: '#93C5FD',
      400: '#60A5FA',
      500: '#3B82F6',
      600: '#2563EB',
      700: '#1D4ED8',
      800: '#1E40AF',
      900: '#1E3A8A',
      950: '#172554'
    },
    formField: {
      borderRadius: '8px',
      paddingX: '0.75rem',
      paddingY: '0.5rem'
    },
    colorScheme: {
      light: {
        primary: {
          color: '#2563EB',
          contrastColor: '#FFFFFF',
          hoverColor: '#1D4ED8',
          activeColor: '#1E40AF'
        },
        formField: {
          borderColor: '#E2E8F0',
          hoverBorderColor: '#93C5FD',
          focusBorderColor: '#2563EB',
          color: '#0F172A',
          placeholderColor: '#64748B'
        }
      }
    }
  }
})

export function globalPlugins(app: App<Element>) {
  app.use(PrimeVue, {
    theme: {
      preset: SmartLeadPreset,
      options: {
        // light theme only in V1
        darkModeSelector: false
      }
    }
  })

  app.directive('tooltip', Tooltip)
  app.use(i18n)
  app.use(ToastPlugin,{
    autoClose: 3000,
    position: 'top-center',
    clearOnUrlChange:false
  })

  const pinia = createPinia()

  pinia.use(({ store }) => {
    store.$router = markRaw(router)
  })

  app.use(pinia)
}
