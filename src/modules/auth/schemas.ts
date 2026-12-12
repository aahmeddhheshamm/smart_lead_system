import * as yup from 'yup'

type T = (key: string, params?: Record<string, unknown>) => string

// Client-side password policy: 8+ characters with letters and numbers. The server applies its
// own (Supabase Auth `minimum_password_length`); this one is never weaker.
export const passwordRule = (t: T) =>
  yup
    .string()
    .required(t('validation.required'))
    .min(8, t('validation.passwordMin', { min: 8 }))
    .matches(/[A-Za-z؀-ۿ]/, t('validation.passwordLetters'))
    .matches(/\d/, t('validation.passwordNumbers'))

const email = (t: T) => yup.string().trim().required(t('validation.required')).email(t('validation.email')).max(254)

export const loginSchema = (t: T) =>
  yup.object({
    email: email(t),
    password: yup.string().required(t('validation.required')),
  })

export const registerSchema = (t: T) =>
  yup.object({
    fullName: yup.string().trim().required(t('validation.required')).max(200),
    email: email(t),
    password: passwordRule(t),
    confirmPassword: yup.string().required(t('validation.required')).oneOf([yup.ref('password')], t('validation.passwordMatch')),
  })

export const forgotSchema = (t: T) => yup.object({ email: email(t) })

export const resetSchema = (t: T) =>
  yup.object({
    password: passwordRule(t),
    confirmPassword: yup.string().required(t('validation.required')).oneOf([yup.ref('password')], t('validation.passwordMatch')),
  })

// organizations.name: 2–120 characters after trimming (backend check constraint)
export const organizationSchema = (t: T) =>
  yup.object({
    name: yup.string().trim().required(t('validation.required')).min(2, t('validation.minLength', { min: 2 })).max(120, t('validation.maxLength', { max: 120 })),
    locale: yup.string().oneOf(['en', 'ar']).required(),
    timezone: yup.string().required(),
  })
