import { describe, expect, it } from 'vitest'
import { digitsOnly, looksLikePhone, phoneSearchDigits, telUrl, toLatinDigits, whatsappUrl } from '@/utils/phone'
import { subscriptionAllowsWrites } from '@/services/api/subscriptionService'

describe('phone helpers', () => {
  it('converts Arabic-Indic and Eastern Arabic-Indic digits', () => {
    expect(toLatinDigits('٠١٠٠١٢٣')).toBe('0100123')
    expect(toLatinDigits('۰۱۲')).toBe('012')
  })

  it('builds search digits that match E.164 numbers', () => {
    expect(digitsOnly('+20 100-123')).toBe('20100123')
    expect(phoneSearchDigits('0100 123')).toBe('100123')
  })

  it('accepts real-looking numbers only', () => {
    expect(looksLikePhone('+20 100 123 4567')).toBe(true)
    expect(looksLikePhone('١٢٣٤٥٦٧')).toBe(true)
    expect(looksLikePhone('12')).toBe(false)
    expect(looksLikePhone('abc12345')).toBe(false)
  })

  it('only links WhatsApp for backend-normalised numbers (no country guessing)', () => {
    expect(whatsappUrl('+201001234567')).toBe('https://wa.me/201001234567')
    expect(whatsappUrl('01001234567')).toBeNull()
    expect(whatsappUrl(null)).toBeNull()
  })

  it('builds tel: links without spaces', () => {
    expect(telUrl('+20 100 123')).toBe('tel:+20100123')
    expect(telUrl('')).toBeNull()
  })
})

describe('subscriptionAllowsWrites (backend rule D4)', () => {
  const now = new Date('2026-06-15T12:00:00Z')
  const days = (n: number) => new Date(now.getTime() + n * 864e5).toISOString()

  it.each([
    ['trial', days(3), true],
    ['trial', days(-1), false],
    ['active', days(10), true],
    ['active', null, true],
    ['past_due', days(-6), true],
    ['past_due', days(-8), false],
    ['cancelled', days(10), false],
    ['expired', days(10), false],
  ] as const)('%s ending %s → %s', (status, end, expected) => {
    expect(subscriptionAllowsWrites({ status, current_period_end: end }, now)).toBe(expected)
  })

  it('lets the server decide when the subscription is unknown', () => {
    expect(subscriptionAllowsWrites(null, now)).toBe(true)
  })
})
