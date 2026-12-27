import js from '@eslint/js';
import compat from 'eslint-plugin-compat';
import unicorn from 'eslint-plugin-unicorn';
import globals from 'globals';
import ts from 'typescript-eslint';

const engine = 'packages/pluvaelia-engine/src/**/*.ts';
const specs = '**/*.spec.ts';
const plainScripts = '**/*.{js,mjs}';

const written = [
  '**/dist/',
  '**/node_modules/',
  '**/*.d.ts',
  '.vercel/',
  '.claude/',
  'local/',
  'demos/studio/',
  // A tool of its own, outside the workspace
  'ai-test/',
  // Copied from ReUI, and kept as they come
  'packages/pluvaelia-studio/src/components/',
];

export default ts.config(
  { ignores: written },
  js.configs.recommended,
  ts.configs.recommendedTypeChecked,
  ts.configs.stylisticTypeChecked,
  {
    name: 'pluvaelia/all',
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        project: ['tsconfig.json', 'packages/*/tsconfig.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { unicorn },
    rules: {
      eqeqeq: 'error',
      'no-empty': ['error', { allowEmptyCatch: true }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { ignoreRestSiblings: true, varsIgnorePattern: '^_', argsIgnorePattern: '^_' },
      ],
      // An empty text counts as no text, which is what || says
      '@typescript-eslint/prefer-nullish-coalescing': 'off',
      'unicorn/prefer-array-some': 'error',
      'unicorn/prefer-includes': 'error',
      'unicorn/prefer-node-protocol': 'error',
      'unicorn/prefer-string-slice': 'error',
    },
  },
  {
    // The engine is a library: it says nothing by itself and runs in every browser of browserslist
    name: 'pluvaelia/engine',
    files: [engine],
    ignores: [specs],
    plugins: { compat },
    settings: { lintAllEsApis: true },
    rules: {
      curly: 'error',
      'no-console': 'error',
      'compat/compat': 'error',
    },
  },
  {
    // Answers of the API and messages between pages come without a type
    name: 'pluvaelia/pages-and-api',
    files: ['packages/pluvaelia-{api,studio}/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },
  {
    // Files without types: what TypeScript cannot know is no mistake here
    name: 'pluvaelia/scripts',
    files: [plainScripts],
    extends: [ts.configs.disableTypeChecked],
  }
);
