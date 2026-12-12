// Phone helpers. The backend owns normalisation (public.normalize_phone → E.164, Egypt by default)
// and stores it in leads.phone_normalized; these helpers only prepare search input and links.

const ARABIC_INDIC = /[٠-٩]/g
const EASTERN_ARABIC_INDIC = /[۰-۹]/g

// "٠١٠٠ ١٢٣" → "0100 123"
export function toLatinDigits(value: string): string {
  return value
    .replace(ARABIC_INDIC, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(EASTERN_ARABIC_INDIC, (d) => String(d.charCodeAt(0) - 0x06f0))
}

export function digitsOnly(value: string): string {
  return toLatinDigits(value).replace(/\D/g, '')
}

// Digits to match against phone_normalized ("+20100…"): a local "0100…" becomes "100…"
export function phoneSearchDigits(value: string): string {
  return digitsOnly(value).replace(/^0+/, '')
}

// Loose input check; the server decides what is valid
export function looksLikePhone(value: string): boolean {
  const latin = toLatinDigits(value).trim()
  return /^\+?[\d\s()\-.]{6,32}$/.test(latin) && digitsOnly(latin).length >= 6
}

// wa.me needs the international number without "+". Only the backend-normalised value is used,
// so no country code is ever guessed on the client.
export function whatsappUrl(phoneNormalized: string | null | undefined): string | null {
  if (!phoneNormalized || !phoneNormalized.startsWith('+')) return null
  const digits = phoneNormalized.slice(1)
  return /^\d{8,15}$/.test(digits) ? `https://wa.me/${digits}` : null
}

export function telUrl(phone: string | null | undefined): string | null {
  if (!phone) return null
  const cleaned = toLatinDigits(phone).replace(/[^\d+]/g, '')
  return cleaned ? `tel:${cleaned}` : null
}
