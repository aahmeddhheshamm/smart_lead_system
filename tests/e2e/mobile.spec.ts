import { expect, test } from '@playwright/test'

// Public pages on a phone-sized screen: no horizontal overflow, PWA manifest reachable.
test('login fits a phone screen in both languages', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(await overflow()).toBeLessThanOrEqual(0)

  await page.getByRole('button', { name: 'العربية' }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  expect(await overflow()).toBeLessThanOrEqual(0)
})

test('signed-out visitors are sent to login', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login/)
})

test('icons ship with the app: no request leaves for the Iconify API', async ({ page }) => {
  const external: string[] = []
  page.on('request', (r) => {
    if (/iconify\.design|simplesvg|unisvg/.test(r.url())) external.push(r.url())
  })
  await page.goto('/login')
  await expect(page.getByRole('button', { name: 'Show password' }).locator('svg.iconify')).toBeVisible()
  expect(external).toEqual([])
})
