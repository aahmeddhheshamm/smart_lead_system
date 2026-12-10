import pluginVue from 'eslint-plugin-vue'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-ignore',
    ignores: ['dist/**', 'dev-dist/**', 'coverage/**', 'playwright-report/**', 'test-results/**', 'components.d.ts', 'src/types/database.types.ts'],
  },
  pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,
  {
    name: 'app/rules',
    rules: {
      // Vue 3 allows single-word names for route pages (Index.vue) and app shells
      'vue/multi-word-component-names': 'off',
      // never render user content as HTML (spec: notes are plain text)
      'vue/no-v-html': 'error',
      // Supabase's generated types leave a few gaps (see docs/INTEGRATION.md); keep `any` visible, not banned
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // no stray console output: it could leak lead data or tokens
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
)
