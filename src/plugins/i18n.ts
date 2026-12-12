import { createI18n } from 'vue-i18n'
import ar from '@/locales/ar.json'
import en from '@/locales/en.json'
import type { Locale } from '@/types/domain'

export const LOCALE_KEY = 'locale'

// Locale codes match the backend (`en` | `ar`). Older builds stored "EN"/"AR".
export function storedLocale(): Locale {
  try {
    const v = (localStorage.getItem(LOCALE_KEY) || '').toLowerCase()
    if (v === 'ar' || v === 'en') return v
    return navigator.language?.toLowerCase().startsWith('ar') ? 'ar' : 'en'
  } catch {
    return 'en'
  }
}

export const i18n = createI18n({
  legacy: false,
  allowComposition: true,
  locale: storedLocale(),
  fallbackLocale: 'en',
  globalInjection: true,
  messages: { en, ar },
})

// Switches the UI language and direction. Only the interface changes: stored business data
// (lead names, notes, property details) is always shown exactly as entered.
export function applyLocale(locale: Locale) {
  ;(i18n.global.locale as any).value = locale
  try {
    localStorage.setItem(LOCALE_KEY, locale)
  } catch {
    /* private mode */
  }
  if (typeof document !== 'undefined') {
    const dir = locale === 'ar' ? 'rtl' : 'ltr'
    document.documentElement.setAttribute('lang', locale)
    document.documentElement.setAttribute('dir', dir)
    document.body?.setAttribute('dir', dir)
  }
}

applyLocale(storedLocale())

export default i18n
