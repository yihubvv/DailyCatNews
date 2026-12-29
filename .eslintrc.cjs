/* eslint-env node */
require('@rushstack/eslint-patch/modern-module-resolution')

module.exports = {
  root: true,
  extends: [
    'plugin:vue/vue3-essential',
    'eslint:recommended',
    '@vue/eslint-config-prettier/skip-formatting'
  ],
  parserOptions: {
    ecmaVersion: 'latest'
  },
  rules: {
    // Prettier handles formatting through ESLint.
    // Editor setup
    // 1. Disable separate Prettier formatting on save.
    // 2. Install the ESLint extension and enable automatic fixes on save.
    'prettier/prettier': [
      'warn',
      {
        singleQuote: true, // Use single quotes.
        semi: false, // Omit semicolons.
        printWidth: 80, // Aim for 80 characters per line.
        trailingComma: 'none', // Omit trailing commas.
        endOfLine: 'auto' // Keep the existing line endings.
      }
    ],
    // ESLint checks code conventions.
    'vue/multi-word-component-names': [
      'warn',
      {
        ignores: ['index'] // Allow index.vue as a single-word name.
      }
    ],
    'vue/no-setup-props-destructure': ['off'], // Skip the check for destructured props.
    // Report undefined variables in the examples for this course.
    'no-undef': 'error'
  }
}
