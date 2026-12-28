// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/** Each feature and the only features it may import. A route may import any of them. */
const ALLOWED_FEATURE_IMPORTS = {
  auth: [],
  feedback: [],
  plan: [],
  setup: [],
  preferences: [],
  privacy: [],
  pantry: ['plan', 'recipes'],
  progress: ['plan'],
  recipes: ['plan', 'progress'],
  reminders: ['plan'],
  review: ['plan', 'recipes'],
  settings: ['plan', 'recipes', 'reminders'],
};

const restrictImports = (...patterns) => ({ 'no-restricted-imports': ['error', { patterns }] });

const featureBoundaries = Object.entries(ALLOWED_FEATURE_IMPORTS).map(([feature, allowed]) => ({
  files: [`src/features/${feature}/**`],
  rules: restrictImports(
    {
      regex: allowed.length ? `^@/src/features/(?!(${allowed.join('|')})$)` : '^@/src/features/',
      message: `"${feature}" may import ${allowed.length ? `only ${allowed.join(' and ')}, through index.ts` : 'no other feature'}. Use relative paths inside the feature.`,
    },
    { regex: '^(\\.\\./){2}', message: 'This leaves the feature. Import with the @/ alias.' },
  ),
}));

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'no-nested-ternary': 'error',
      'no-console': ['error', { allow: ['error'] }],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    files: ['src/app/**'],
    rules: restrictImports({ regex: '^@/src/features/[^/]+/', message: "Import from the feature's index.ts." }),
  },
  {
    files: ['src/lib/**', 'components/**'],
    rules: restrictImports({ regex: 'src/features/', message: 'Shared code must not depend on a feature.' }),
  },
  ...featureBoundaries,
  {
    files: ['__tests__/**'],
    rules: { 'max-lines': 'off', '@typescript-eslint/no-explicit-any': 'off' },
  },
]);
