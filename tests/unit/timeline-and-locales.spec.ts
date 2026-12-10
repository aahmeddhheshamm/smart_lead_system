import { describe, expect, it } from 'vitest'
import en from '@/locales/en.json'
import ar from '@/locales/ar.json'
import { describeActivity, type DescribeContext } from '@/modules/activities/describe'
import { applyLocale, i18n } from '@/plugins/i18n'

const ctx: DescribeContext = {
  stageName: (id) => `stage:${id}`,
  memberName: (id) => (id ? `member:${id}` : 'Unassigned'),
  sourceName: (id) => `source:${id}`,
  label: (group, key) => `${group}.${key}`,
}

describe('describeActivity', () => {
  it('describes stage changes, including the lost reason', () => {
    expect(describeActivity({ type: 'stage_changed', metadata: { from_stage_id: 'a', to_stage_id: 'b' } } as any, ctx)).toEqual({
      key: 'timeline.stageChanged',
      params: { from: 'stage:a', to: 'stage:b' },
    })
    expect(describeActivity({ type: 'stage_changed', metadata: { from_stage_id: 'a', to_stage_id: 'l', lost_reason: 'competitor' } } as any, ctx).params.reason).toBe(
      'lostReasons.competitor',
    )
  })

  it('distinguishes assignment from unassignment', () => {
    expect(describeActivity({ type: 'assigned', metadata: { to_user_id: 'u1' } } as any, ctx).key).toBe('timeline.assigned')
    expect(describeActivity({ type: 'assigned', metadata: { from_user_id: 'u1', to_user_id: null } } as any, ctx).key).toBe('timeline.unassigned')
  })

  it('lists changed field names (never values) with the locale joiner', () => {
    const d = describeActivity({ type: 'updated', metadata: { fields: ['email', 'phone'] } } as any, { ...ctx, list: (x) => x.join(' + ') })
    expect(d.params.fields).toBe('fieldNames.email + fieldNames.phone')
  })

  it('maps manual activity types to their own message', () => {
    expect(describeActivity({ type: 'whatsapp', metadata: {} } as any, ctx).key).toBe('timeline.manual.whatsapp')
  })
})

const flat = (o: object, p = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [`${p}${k}`]))

describe('locales', () => {
  it('English and Arabic define exactly the same keys', () => {
    expect(flat(ar).sort()).toEqual(flat(en).sort())
  })

  it('every system and manual timeline entry has a message', () => {
    for (const k of ['created', 'stageChanged', 'stageChangedLost', 'assigned', 'unassigned', 'updated', 'taskCreated', 'taskCompleted', 'taskReopened', 'noteAdded', 'archived', 'restored'])
      expect(flat(en)).toContain(`timeline.${k}`)
    for (const k of ['call', 'meeting', 'whatsapp', 'email', 'other']) expect(flat(en)).toContain(`timeline.manual.${k}`)
  })

  it('switches document direction with the language', () => {
    applyLocale('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
    expect(i18n.global.locale.value).toBe('ar')
    applyLocale('en')
    expect(document.documentElement.dir).toBe('ltr')
  })
})

describe('i18n coverage', () => {
  it('every translation key referenced in the source exists in both languages', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs')
    const { join } = await import('node:path')
    const { P } = await import('@/config/permissions')
    const files: string[] = []
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name)
        if (statSync(p).isDirectory()) walk(p)
        else if (/\.(vue|ts)$/.test(name) && !name.endsWith('.d.ts') && !name.includes('database.types')) files.push(p)
      }
    }
    walk('src')
    const groups = Object.keys(en).join('|')
    const pattern = new RegExp(`["'\`]((?:${groups})\\.[A-Za-z0-9_]+(?:\\.[A-Za-z0-9_]+)*)["'\`]`, 'g')
    const permissions = new Set<string>(Object.values(P))
    const enKeys = new Set(flat(en))
    const arKeys = new Set(flat(ar))
    const missing = new Set<string>()
    for (const f of files) {
      const source = readFileSync(f, 'utf8')
      for (const m of source.matchAll(pattern)) {
        const key = m[1]!
        if (permissions.has(key) || f.includes('/services/')) continue
        // `v-if="auth.organization"` / `:name="auth.displayName"` are expressions, not keys
        if (/(?:\sv-[a-z-]+|\s:[a-zA-Z-]+)=$/.test(source.slice(Math.max(0, m.index! - 30), m.index))) continue
        if (!enKeys.has(key) || !arKeys.has(key)) missing.add(`${key} (${f})`)
      }
    }
    expect([...missing]).toEqual([])
  })
})
