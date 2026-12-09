# TOOLCHAIN — versões fixadas

Versões verificadas no registro npm em 2026-12-08 e escolhidas por compatibilidade com o
ambiente real (VS Code 1.142.0, Node 26.2.0). Não instalar `latest` sem revisar esta tabela.

## Dependências de produção

| Pacote | Versão | Motivo |
| --- | --- | --- |
| `react` | 19.3.1 | Webview |
| `react-dom` | 19.3.1 | Webview |
| `zustand` | 5.1.0 | estado da Webview |
| `zod` | 4.6.7 | validação runtime nas bordas |

## Dependências de desenvolvimento

| Pacote | Versão | Motivo |
| --- | --- | --- |
| `typescript` | **6.0.3** | ver nota 1 |
| `@types/vscode` | **1.140.0** | ver nota 2 |
| `@types/node` | 22.20.7 | satisfaz Vitest (`^22`) e não declara APIs que o host não tem |
| `@types/react` / `@types/react-dom` | 19.3.3 / 19.3.0 | — |
| `esbuild` | 0.28.2 | bundle da extensão |
| `vite` | 8.4.2 | bundle da Webview |
| `@vitejs/plugin-react` | 6.3.1 | peers extras são **opcionais** |
| `vitest` | 5.1.2 | testes unitários |
| `@vitest/coverage-v8` | 5.1.2 | cobertura (mesma versão do Vitest) |
| `eslint` | 10.16.0 | lint |
| `typescript-eslint` | 8.75.0 | peer aceita eslint `^10.0.0` |
| `@vscode/vsce` | 4.1.1 | empacotamento |
| `@vscode/test-cli` / `@vscode/test-electron` | 0.0.15 / 3.1.0 | testes de integração |

## Notas de compatibilidade

**1. TypeScript não pode ser 7.x.** `typescript-eslint@8.75.0` declara
`peerDependencies.typescript: ">=4.8.4 <6.1.0"`. O `latest` do TypeScript é 7.0.2 (o compilador
reescrito em Go) e **nenhuma versão publicada do typescript-eslint o suporta** hoje. Usar
`6.0.3`, que está dentro do intervalo aceito. Revisar quando o typescript-eslint anunciar
suporte a 7.

**2. `@types/vscode` não pode passar da versão instalada.** O VS Code instalado é 1.142.0. O
registro não publica 1.142.x; as opções próximas são 1.140.0 e 1.144.0. Usar **1.140.0** e
declarar `engines.vscode: "^1.140.0"`: com 1.144.0 o TypeScript aceitaria APIs que não existem
no 1.142 e o erro só apareceria em runtime.

**3. Vitest 5 exige Vite `^8`.** Vite 7 e Vitest 5 não são compatíveis; ambos devem ser 8.x.

**4. ESLint 10 + typescript-eslint 8.75** é combinação suportada (`peer: ^8.57 || ^9 || ^10`).

## Regra de atualização

Atualizar uma versão exige: rodar `npm run typecheck && npm run lint && npm run test &&
npm run build`, e atualizar esta tabela no mesmo commit. Versões fora da tabela precisam de
justificativa no Task Contract.
