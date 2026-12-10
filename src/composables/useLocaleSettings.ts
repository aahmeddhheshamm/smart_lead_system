import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { applyLocale } from '@/plugins/i18n'
import type { Locale } from '@/types/domain'

export const useLocaleSettings = () => {
  const { locale, t, te } = useI18n({ useScope: 'global' })

  const current = computed<Locale>(() => (locale.value === 'ar' ? 'ar' : 'en'))
  const direction = computed(() => (current.value === 'ar' ? 'rtl' : 'ltr'))
  const isRtl = computed(() => direction.value === 'rtl')

  const changeLocale = (lang: Locale) => applyLocale(lang)

  // Translate a language-neutral key (enum value, stage/source key), falling back to a stored name
  const label = (group: string, key: string | null | undefined, fallback?: string | null) => {
    if (key && te(`${group}.${key}`)) return t(`${group}.${key}`)
    return fallback ?? key ?? '—'
  }

  // Default stages/sources are stored in the organization's language when it is created and owners may
  // rename them. Translate by key only while the stored name is still one of the seeded names, so a
  // renamed stage keeps the name its owner chose.
  const seededLabel = (group: string, key: string | null | undefined, name: string) => {
    if (!key || !te(`${group}.${key}`)) return name
    const seeded = (['en', 'ar'] as const).map((l) => t(`${group}.${key}`, {}, { locale: l }))
    return seeded.includes(name.trim()) ? t(`${group}.${key}`) : name
  }

  return { t, te, locale: current, direction, isRtl, changeLocale, label, seededLabel }
}
