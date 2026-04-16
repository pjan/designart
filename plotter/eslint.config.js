import js from '@eslint/js';
import ts from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

export default ts.config(
  js.configs.recommended,
  ...ts.configs.recommended,
  ...svelte.configs['flat/recommended'],
  {
    files: ['**/*.svelte'],
    languageOptions: {
      parserOptions: {
        parser: ts.parser,
      },
    },
  },
  {
    files: ['**/*.svelte.ts'],
    languageOptions: {
      parser: ts.parser,
    },
  },
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
  {
    rules: {
      // Warn on unused vars but allow leading-underscore prefix to suppress
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // Enforce type imports for types — required by verbatimModuleSyntax
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      // No any — use unknown + type guards instead
      '@typescript-eslint/no-explicit-any': 'error',
      // False positive: fires on all <a href> and goto() in templates, not just
      // the onNavigate-callback context it was designed for
      'svelte/no-navigation-without-resolve': 'off',
      // No non-null assertions — with noUncheckedIndexedAccess enforced, ! hides real gaps
      '@typescript-eslint/no-non-null-assertion': 'error',
    },
  },
  {
    files: ['test/**/*.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
  {
    ignores: ['dist/**', 'build/**', 'node_modules/**', '.svelte-kit/**', 'coverage/**'],
  },
);
