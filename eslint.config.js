import ts from 'typescript-eslint'
import svelte from 'eslint-plugin-svelte'
export default [
  ...ts.configs.recommended,
  ...svelte.configs.recommended,
  {
    files: ['src/**/*.{js,ts,svelte}'],
    rules: { 'no-alert': 'error' },
  },
  {
    files: ['**/*.svelte'],
    languageOptions: { parserOptions: { parser: ts.parser } },
    rules: { 'svelte/no-navigation-without-resolve': 'off' },
  },
]
