// Bundles the Lucide icons the app uses into src/assets/icons.json, so icons render offline (PWA)
// and the browser never asks the public Iconify API for them. Runs before dev and build.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { getIcons } from '@iconify/utils'
import { icons as lucide } from '@iconify-json/lucide'

const names = new Set()
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path)
    else if (/\.(vue|ts)$/.test(name)) for (const m of readFileSync(path, 'utf8').matchAll(/lucide:([a-z0-9-]+)/g)) names.add(m[1])
  }
}
walk('src')

const subset = getIcons(lucide, [...names].sort())
const missing = [...names].filter((n) => !subset?.icons[n] && !subset?.aliases?.[n])
if (missing.length) {
  console.error(`Unknown Lucide icons: ${missing.join(', ')}`)
  process.exit(1)
}
writeFileSync('src/assets/icons.json', `${JSON.stringify(subset)}\n`)
console.warn(`icons: ${names.size} Lucide icons bundled`)
