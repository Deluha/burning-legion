import tseslint from 'typescript-eslint';

const reason = 'The engine must give the same plan on every machine.';
const banned = (selector, message) => ({ selector, message: `${message} ${reason}` });

export default tseslint.config(
  { ignores: ['node_modules/', 'dist/', 'coverage/'] },
  ...tseslint.configs.recommended,
  {
    // The rules in CLAUDE.md for engine/, as far as a linter can see them. Its tsconfig.json
    // does the rest: browser and Node names don't exist there.
    files: ['engine/**'],
    rules: {
      '@typescript-eslint/triple-slash-reference': [
        'error',
        { lib: 'never', path: 'never', types: 'never' },
      ],
      '@typescript-eslint/no-non-null-assertion': 'off',
      'no-restricted-globals': [
        'error',
        ...['Date', 'Intl', 'WeakRef', 'FinalizationRegistry', 'Atomics', 'SharedArrayBuffer'],
        ...['parseFloat', 'eval', 'Function', 'globalThis'],
      ],
      'no-restricted-imports': ['error', { patterns: [{ regex: '^(?!\\./)' }] }],
      'no-restricted-syntax': [
        'error',
        banned("BinaryExpression[operator='/']", 'No division, because it makes fractions.'),
        banned("AssignmentExpression[operator='/=']", 'No division, because it makes fractions.'),
        banned("BinaryExpression[operator='**']", 'No powers, because they can make fractions.'),
        banned("AssignmentExpression[operator='**=']", 'No powers, because they can make fractions.'),
        banned("MemberExpression[object.name='Number'][property.name='parseFloat']", 'No fractions.'),
        banned("VariableDeclarator[init.name='Math']", 'Call the functions of Math by name.'),
        banned("Literal[raw=/^[0-9_]*\\.|^[0-9][0-9_.]*e/i]", 'No fractions.'),
        banned(
          "MemberExpression[object.name='Math'][property.name!=/^(abs|imul|max|min)$/]",
          'Only whole-number functions of Math.',
        ),
        banned('MemberExpression[property.name=/^(toLocale|localeCompare)/]', 'No locales.'),
        banned('ImportExpression', 'No loading of code.'),
        banned('AwaitExpression', 'No waiting.'),
      ],
    },
  },
);
