// Renders the PWA / home-screen PNG icons from the brand mark with Playwright's Chromium
// (no native image tooling needed). Run: npm run pwa:icons
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const OUT = new URL('../public/icons/', import.meta.url)
mkdirSync(OUT, { recursive: true })

// The house + trend mark, drawn on a 40×40 grid
const MARK = `
  <path d="M10 19.5 20 11l10 8.5V29a1 1 0 0 1-1 1H11a1 1 0 0 1-1-1z" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M14.5 25.5l3.5-3.5 3 2.5 4.5-5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`

// "any" icons keep the rounded tile; maskable icons fill the square and keep the mark inside the
// 80% safe zone, since the platform applies its own mask.
const icons = [
  { file: 'icon-192.png', size: 192, svg: `<rect width="40" height="40" rx="9" fill="#2563EB"/>${MARK}` },
  { file: 'icon-512.png', size: 512, svg: `<rect width="40" height="40" rx="9" fill="#2563EB"/>${MARK}` },
  { file: 'maskable-512.png', size: 512, svg: `<rect width="40" height="40" fill="#2563EB"/><g transform="translate(4 4) scale(0.8)">${MARK}</g>` },
  { file: 'apple-touch-icon.png', size: 180, svg: `<rect width="40" height="40" fill="#2563EB"/><g transform="translate(3 3) scale(0.85)">${MARK}</g>` },
]

const browser = await chromium.launch()
const page = await browser.newPage({ deviceScaleFactor: 1 })
for (const icon of icons) {
  await page.setViewportSize({ width: icon.size, height: icon.size })
  await page.setContent(
    `<html><body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="${icon.size}" height="${icon.size}">${icon.svg}</svg></body></html>`,
  )
  await page.screenshot({ path: new URL(icon.file, OUT).pathname, omitBackground: true })
  console.warn(`icons/${icon.file}`)
}
await browser.close()
