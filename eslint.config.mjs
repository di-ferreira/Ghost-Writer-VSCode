// Flat config do ESLint 10 com typescript-eslint (recommended).
//
// Nota: `@eslint/js` não está na tabela de versões fixadas da TOOLCHAIN e
// não é exigido pelo contrato ("typescript-eslint recommended"), então o
// preset de base JS é omitido — apenas o recommended do typescript-eslint.
import ts from 'typescript-eslint';

export default [
  // `ts.configs.recommended` é um array de configs flat (base, eslint-recommended
  // e recommended TS); precisa ser espalhado no array do config.
  ...ts.configs.recommended,
  {
    // Arquivos JS/CJS da raiz (ex.: esbuild.js): fonte tipo script.
    // `no-require-imports` é desligado para CJS puro de scripts de build
    // (esbuild.js) — o contrato exige esbuild.js em CommonJS.
    files: ['*.js', '*.mjs', '*.cjs'],
    languageOptions: {
      sourceType: 'script',
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    // ADR-0002: `domain` e `application` não podem depender de VS Code, React
    // nem de SDK de provedor. A regra é arquitetural, então precisa ser
    // verificada por lint — não basta estar documentada.
    files: ['src/domain/**/*.ts', 'src/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'vscode',
              message: 'ADR-0002: domain/application não importam vscode. Isole o acesso em src/extension.',
            },
          ],
          patterns: [
            {
              group: ['react', 'react-dom', 'react/*', 'react-dom/*', '@vitejs/*'],
              message: 'ADR-0002: domain/application não importam React nem ferramentas de UI.',
            },
            {
              group: ['openai', '@anthropic-ai/*', 'ollama', '@lmstudio/*'],
              message: 'ADR-0002: SDK de provedor só em src/infrastructure/providers.',
            },
          ],
        },
      ],
    },
  },
  {
    ignores: ['out/**', 'dist/**', 'node_modules/**', 'coverage/**', '.vscode-test/**'],
  },
];
