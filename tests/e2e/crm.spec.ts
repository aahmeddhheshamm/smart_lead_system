import { expect, test, type Page } from '@playwright/test'

// One owner journey through the V1 scope, in order: sign up → workspace → lead → note → stage →
// follow-up → language → logout. Serial because each step builds on the previous one, and one
// sign-up per run keeps well under the local auth rate limit.
test.describe.configure({ mode: 'serial' })

const stamp = Date.now()
const owner = { name: 'Salma Hassan', email: `owner.${stamp}@example.com`, password: 'Workspace2026' }
const leadName = `Karim Nabil ${stamp}`
let page: Page

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage()
})
test.afterAll(async () => {
  await page.close()
})

test('a new owner registers and creates a workspace', async () => {
  await page.goto('/register')
  await page.getByLabel('Full name').fill(owner.name)
  await page.getByLabel('Email').fill(owner.email)
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill(owner.password)
  await page.getByLabel('Confirm password').fill(owner.password)
  await page.getByRole('button', { name: 'Create account' }).click()

  await expect(page).toHaveURL(/\/onboarding$/)
  await page.getByLabel('Workspace name').fill(`Nile Homes ${stamp}`)
  await page.getByRole('button', { name: 'Create workspace' }).click()

  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { name: 'Welcome to your workspace' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Key numbers' }).getByText('Active leads')).toBeVisible()
})

test('creates a lead with requirements and a first follow-up', async () => {
  await page.getByRole('link', { name: 'Leads' }).first().click()
  await expect(page.getByText('No leads yet')).toBeVisible()
  await page.getByRole('button', { name: 'New lead' }).first().click()

  const form = page.getByRole('dialog')
  await form.getByLabel('Full name').fill(leadName)
  await form.getByLabel('Phone').fill('٠١٠٠ ١٢٣ ٤٥٦٧')
  await form.getByLabel('Purpose').selectOption({ label: 'Buy' })
  await form.getByLabel('Property type').selectOption({ label: 'Apartment' })
  await form.getByLabel('Min budget').fill('2000000')
  await form.getByLabel('Max budget').fill('3500000')
  await form.getByLabel('Next follow-up').fill('2030-01-15T10:00')
  await form.getByRole('button', { name: 'Create lead' }).click()

  await expect(page).toHaveURL(/\/leads\/[0-9a-f-]{36}$/)
  await expect(page.getByRole('heading', { name: leadName })).toBeVisible()
  // the backend normalised the Arabic-Indic number to E.164, which drives the WhatsApp link
  await expect(page.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', 'https://wa.me/201001234567')
  await expect(page.getByText('Created the lead in New')).toBeVisible()
})

test('adds a note that is shown as plain text', async () => {
  const note = 'Prefers <b>New Cairo</b>, call after 6pm'
  const input = page.getByRole('textbox', { name: 'Add note' })
  await input.fill(note)
  await page.locator('form').filter({ has: input }).getByRole('button', { name: 'Add note' }).click()
  await expect(page.getByText(note, { exact: true })).toBeVisible()
  await expect(page.locator('b', { hasText: 'New Cairo' })).toHaveCount(0)
})

test('moves the lead to another stage and records it in the timeline', async () => {
  await page.getByRole('button', { name: 'Change stage' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('Contacted', { exact: true }).click()
  await dialog.getByRole('button', { name: 'Move' }).click()
  await expect(page.getByText('Moved from New to Contacted')).toBeVisible()
})

test('Lost requires a reason before the move is allowed', async () => {
  await page.getByRole('button', { name: 'Change stage' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('Lost', { exact: true }).click()
  await expect(dialog.getByRole('button', { name: 'Move' })).toBeDisabled()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
})

test('the follow-up appears on the tasks page and can be completed', async () => {
  await page.getByRole('link', { name: 'Tasks' }).first().click()
  await page.getByRole('tab', { name: /Upcoming/ }).click()
  const item = page.getByText(leadName).first()
  await expect(item).toBeVisible()
  await page.getByRole('button', { name: 'Mark as done' }).first().click()
  await expect(page.getByText('Task completed')).toBeVisible()
  await page.getByRole('tab', { name: /Completed/ }).click()
  await expect(page.getByText(leadName).first()).toBeVisible()
})

test('switches to Arabic with right-to-left layout, and back', async () => {
  await page.getByRole('button', { name: 'العربية' }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
  await expect(page.getByRole('link', { name: 'العملاء' }).first()).toBeVisible()
  // stored business data is never translated
  await page.getByRole('link', { name: 'العملاء' }).first().click()
  await expect(page.getByText(leadName).first()).toBeVisible()

  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
})

test('logout clears tenant data and protects the app', async () => {
  await page.getByLabel('Search by name, phone or email').fill('Karim')
  await page.getByRole('button', { name: 'Account' }).click()
  await page.getByRole('menuitem', { name: 'Log out' }).click()
  await expect(page).toHaveURL(/\/login$/)

  const leftovers = await page.evaluate(() => [
    ...Object.keys(sessionStorage).filter((k) => k.startsWith('smartlead.')),
    ...Object.keys(localStorage).filter((k) => k.startsWith('smartlead.')),
  ])
  expect(leftovers).toEqual([])

  await page.goto('/leads')
  await expect(page).toHaveURL(/\/login\?redirect=(%2F|\/)leads$/)
  await expect(page.getByText(leadName)).toHaveCount(0)
})

test('signs back in and returns to the page they asked for', async () => {
  await page.getByLabel('Email').fill(owner.email)
  await page.getByRole('textbox', { name: 'Password', exact: true }).fill(owner.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/leads$/)
  await expect(page.getByText(leadName).first()).toBeVisible()
})

test('a wrong password shows a clear error', async ({ browser }) => {
  const fresh = await browser.newPage()
  await fresh.goto('/login')
  await fresh.getByLabel('Email').fill(owner.email)
  await fresh.getByRole('textbox', { name: 'Password', exact: true }).fill('wrong-password-1')
  await fresh.getByRole('button', { name: 'Sign in' }).click()
  await expect(fresh.getByText('The email or password is incorrect.')).toBeVisible()
  await fresh.close()
})
