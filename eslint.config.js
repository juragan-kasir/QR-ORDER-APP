import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      // React Compiler-era rules: flag existing data-fetching patterns.
      // Downgraded until the hooks are refactored (e.g. to react-query).
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/purity': 'warn',
    },
  },
  {
    // UI-D4 (POS-APP design/ui-kit/eslint/ban-format.js): one format layer.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/lib/format.ts', 'src/**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='toLocaleString'][arguments.length=0]",
          message: 'Pakai lib/format; toLocaleString() tanpa argumen ikut bahasa HP ("Rp25,000").',
        },
        {
          selector: 'TemplateElement[value.raw=/Rp\\s?$/], JSXText[value=/Rp\\s*$/]',
          message: 'Pakai formatRupiah() dari lib/format.',
        },
      ],
    },
  },
])
