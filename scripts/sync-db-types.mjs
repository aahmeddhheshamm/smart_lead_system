// Copies the generated Supabase types from the backend repository.
// Run after the backend changes its schema: npm run types:sync
// Override the backend location with BACKEND_DIR=/path/to/smart_lead_crm_backend
import { copyFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const backend = resolve(process.env.BACKEND_DIR ?? '../smart_lead_crm_backend')
const source = resolve(backend, 'types/database.types.ts')
const target = resolve('src/types/database.types.ts')

if (!existsSync(source)) {
  console.error(`Not found: ${source}\nRun "npm run gen:types" in the backend first, or set BACKEND_DIR.`)
  process.exit(1)
}
copyFileSync(source, target)
console.warn(`Copied ${source} -> ${target}`)
