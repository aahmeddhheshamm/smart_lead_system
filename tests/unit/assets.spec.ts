import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import icons from '@/assets/icons.json'

// The bundled icon set must cover every icon the source uses (regenerate: node scripts/build-icons.mjs)
describe('bundled icons', () => {
  it('include every lucide icon referenced in src', () => {
    const used = new Set<string>()
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name)
        if (statSync(p).isDirectory()) walk(p)
        else if (/\.(vue|ts)$/.test(name)) for (const m of readFileSync(p, 'utf8').matchAll(/lucide:([a-z0-9-]+)/g)) used.add(m[1]!)
      }
    }
    walk('src')
    const available = new Set([...Object.keys(icons.icons), ...Object.keys((icons as { aliases?: object }).aliases ?? {})])
    expect([...used].filter((n) => !available.has(n))).toEqual([])
  })
})
