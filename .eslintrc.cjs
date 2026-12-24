// The wheel's own numbers are read in one place, wheelTurn: a handler that reads them itself writes on the event, a jump a
// notch beside everything that glides (docs/ux_scene.md, "The wheel")
const WHEEL_SAID = 'Read the wheel by wheelTurn and move by it through createScroller (src/lib/scroll_motion.ts), or a slider\'s value through turnValue (src/lib/value_scroll.ts): never write on the event (docs/ux_scene.md, "The wheel").'

module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react-hooks/recommended'
  ],
  // src/components/ui is shadcn's generated code, kept as the generator writes it; scratch/ a task's own files
  // that are not the change (CLAUDE.md, "Working here")
  ignorePatterns: ['dist', '.eslintrc.cjs', 'src/components/ui', 'scratch'],
  parser: '@typescript-eslint/parser',
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': [
      'warn',
      { allowConstantExport: true }
    ],
    'semi': ['error', 'never'],
    'quotes': ['error', 'single'],
    'indent': ['error', 2],
    'space-before-function-paren': ['error', 'always'],
    'keyword-spacing': ['error', { 'before': true, 'after': true }],
    'eqeqeq': ['error', 'always'],
    'comma-spacing': ['error', { 'before': false, 'after': true }],
    'no-restricted-syntax': [
      'error',
      { selector: 'MemberExpression[property.name=/^delta[XY]$/]', message: WHEEL_SAID },
      { selector: 'ObjectPattern > Property[key.name=/^delta[XY]$/]', message: WHEEL_SAID }
    ]
  },
  overrides: [{ files: ['src/lib/scroll_motion.ts'], rules: { 'no-restricted-syntax': 'off' } }]
}

