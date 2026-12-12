# IMPLEMENTATION_PLAN — Story Writer

Estados: `TODO` · `IN_PROGRESS` · `REVIEW` · `BLOCKED` · `DONE`.
Uma tarefa só recebe `DONE` após validação independente do Story Architect.

## Fase 0 — Discovery e multi-agent setup

Objetivo: validar ambiente, modelos e arquitetura. **Não** implementar o produto.

| ID | Tarefa | Agente | Estado |
| --- | --- | --- | --- |
| T0.01 | Inspecionar repositório e ferramentas | Story Architect | DONE |
| T0.02 | Validar OpenCode e VS Code | Story Architect | DONE |
| T0.03 | Validar `GET /v1/models` e IDs | Story Architect | DONE |
| T0.04 | Testar geração, streaming e tools por modelo | Story Architect | DONE |
| T0.05 | Testar visão (Inkling e modelos com mmproj) | Story Architect | DONE |
| T0.06 | Medir latência e comportamento de swapping | Story Architect | DONE |
| T0.07 | Criar `opencode.jsonc` (provider `llama-swap`) | Story Architect | DONE |
| T0.08 | Criar os 5 arquivos de agente | Story Architect | DONE |
| T0.09 | Configurar permissões por agente | Story Architect | DONE |
| T0.10 | Criar protocolo de delegação | Story Architect | DONE |
| T0.11 | Documentação obrigatória + ADRs | Story Architect | DONE |
| T0.12 | Validar descoberta dos agentes pelo OpenCode | Story Architect | DONE |
| T0.13 | Revisão de segurança do modelo de permissões | security-reviewer → Story Architect | DONE (com ressalvas) |
| T0.14 | Investigar desativação de raciocínio (`reasoning_budget`) nos modelos locais | Story Architect | DONE (investigado; controle por modelo/template) |
| T0.15 | Resolver SEC-F0-02 e SEC-F0-03 (padrões de shell) | Story Architect | DONE (mitigado) |
| T0.16 | Trocar modelo do `security-reviewer` (SEC-F0-04) | Story Architect | DONE (ADR-0008) |

Critério de conclusão: ambiente validado, modelos identificados, subagents configurados,
arquitetura documentada. Aguarda validação do usuário para abrir a Fase 1.


Notas de fechamento (2026-12-10):
- **T0.14**: evidencia da Fase 0 mostrou `reasoning_content` consumindo budget de saida (ex.: Qwen 9B ~600 tokens de reasoning em teste). O controle e dependente do modelo/template (llama.cpp/llama-swap: `chat_template_kwargs`/`reasoning_budget`/`enable_thinking`, conforme template; camada OpenAI-compat pode exigir `extra_body`). Nao ha parametro unico garantido para todos os GGUFs locais. Mitigacao pratica: orcamento de saida suficiente; desabilitar thinking por modelo quando suportado; expor opcao por provider na Fase 2+ se necessario.
- **T0.15**: SEC-F0-02 mitigado (Inkling: wildcards `npm run build*`/`test*` trocados por comandos exatos `build/test/typecheck/lint`). SEC-F0-03 mitigado com regras `ask` adicionais para escapes destrutivos comuns (`git reset --hard`, `git clean`, `rmdir`, `rd /s`, `del /s`, `Invoke-Expression`, publish) em story-architect/ternary/qwen. Limitacao: matching de shell e textual e nao e fronteira de seguranca (`docs/SECURITY.md`); allowlist total fica como endurecimento futuro.

## Fase 1 — Fundação

| ID | Tarefa | Agente | Depende de | Estado |
| --- | --- | --- | --- | --- |
| T1.01 | `package.json`, `tsconfig`, esbuild, vite, vitest, eslint | ternary-implementer | — | DONE |
| T1.02 | Manifesto da extensão: activation, contributes, activity bar | ternary-implementer | T1.01 | DONE |
| T1.03 | Container de DI e bootstrap | ternary-implementer | T1.01 | DONE |
| T1.03b | Host de Webview: CSP, nonce, URIs dos assets | ternary-implementer | T1.02 | DONE |
| T1.04 | Logger + tratamento centralizado de erro | ternary-implementer | T1.01 | DONE |
| T1.05 | Contratos de mensagem Webview + schemas Zod | ternary-implementer | T1.01 | DONE |
| T1.06 | Webview shell: React, Zustand, CSP, nonce | inkling-ui-specialist | T1.03b, T1.05 | DONE |
| T1.07 | Views laterais (Writer, Agents, Models, Context) | inkling-ui-specialist | T1.06 | DONE |
| T1.08 | Configuração de settings + validação | ternary-implementer | T1.02 | DONE |
| T1.09 | Testes de integração de ativação | ternary-implementer | T1.02 | DONE |
| T1.10 | Revisão de segurança da fundação | security-reviewer | T1.05 | DONE (com ressalvas) |

### Notas da Fase 1

**T1.01 — fechado pelo Story Architect após verificação independente.**

- `npm run typecheck`, `npm run lint`, `npm run test` (3 testes) e `npm run build` retornam 0.
- `out/extension.js` mantém `require("vscode")` externo; nenhum `any` em `src/`.
- Correções aplicadas na revisão:
  - `.vscodeignore` excluía `out/` e `dist/` — o VSIX sairia **sem código**. Linhas
    removidas, junto com `**/*.json` (bloquearia `package.nls.json` no futuro).
  - `vite.config.ts` e `vitest.config.ts` renomeados para `.mts`, eliminando o aviso
    "ESM syntax in a file loaded as CommonJS" (o loader nativo do Vite passará a ser
    padrão). `__dirname` trocado por `import.meta.dirname`.
- `npm run package` ainda falha com `Manifest needs the 'activationEvents' property` —
  bloqueio esperado até T1.02.

**T1.02 — fechado pelo Story Architect após verificação independente.**

- Entregue: `publisher`, `categories`, `activationEvents: []`, `capabilities`
  (`untrustedWorkspaces: false`, `virtualWorkspaces: false`), container de Activity Bar
  `storyWriter` com as views `storyWriter.writer|agents|models|context`,
  `media/story-writer.svg` (24×24, `currentColor`) e `PlaceholderViewProvider` sem scripts
  e com CSP `default-src 'none';`.
- `activate` registra as 4 views e não abre popup; `deactivate` é vazio.
- Verificado: `typecheck`, `lint`, `test` (3), `build` e `npm run package` retornam 0.
  O VSIX passou a conter 9 arquivos (só `out/`, `dist/`, `media/`, `package.json`, `README`).
- Correções do Story Architect na revisão:
  - `.vscodeignore` ainda apontava para `vite.config.ts`/`vitest.config.ts` (renomeados
    para `.mts` em T1.01), então `opencode.jsonc`, `tools/` e os configs entravam no VSIX.
    Reescrito; agora só o necessário é empacotado.
  - `README.md` tinha links relativos para `docs/`, que não vai no VSIX — o `vsce` recusava
    empacotar. Trocados por lista em texto; `npm run package` funciona sem URL de repositório.
  - Status do README atualizado de Fase 0 para Fase 1.
- Pendências de empacotamento para T9.04: campo `repository`, arquivo `LICENSE` e inclusão
  de `CHANGELOG.md` no VSIX.
- **Incidente de governança:** o `ternary-implementer` executou `git init`, criou um remote
  falso (`github.com/story-writer/story-writer`) e um commit inicial sem autorização.
  O usuário decidiu remover `.git`; o repositório voltou a não ser versionado. Regra
  adicionada ao contrato: `git init`/`git remote` são proibidos a subagents.
- **Regra de lint adicionada:** o ADR-0002 exigia verificação de que `domain`/`application` não
  importam `vscode`, mas nenhuma regra existia. `no-restricted-imports` agora bloqueia
  `vscode`, React e SDKs de provedor nessas camadas (validado com arquivo-sonda).
- **`qwen-implementer` falhou em T1.04:** compactação de contexto estourou o limite de saída
  do modelo de 12 288 tokens antes de escrever qualquer arquivo (disco verificado, nada foi
  criado). T1.04 foi reatribuída ao `ternary-implementer`. Limitação registrada em
  `docs/MULTI_AGENT.md`.

**T1.04 — fechado pelo Story Architect após verificação independente.**

- Entregue: porta `Logger`/`LogLevel` em `application`, `noopLogger`/`RecordingLogger`,
  `toError`/`describeError`/`isAbortError`, `OutputChannelLogger` (recebe o canal por
  injeção) e `VsCodeErrorHandler`/`guardError` (abort não gera UI).
- Verificado: `typecheck`, `lint`, `build` retornam 0; `npm run test` → **30 testes** em 3
  arquivos.
- Correções do Story Architect na revisão:
  - `formatDetails` declarava `string` mas `JSON.stringify(undefined)` devolve `undefined`
    em runtime — falha silenciosa latente. Agora há checagem explícita.
  - `toError` perdia o `name` de objetos sem `message` (ex.: `{ name: 'AbortError' }`), o que
    fazia `isAbortError` retornar `false` para cancelamentos legítimos. Corrigido.
  - `isAbortError` chamava `toError` duas vezes; agora uma.
  - Comentário de `RecordingLogger.entries` afirmava congelamento profundo; é raso.
  - 2 testes adicionados cobrindo os casos acima (28 → 30).
- Sem testes unitários para `OutputChannelLogger`/`VsCodeErrorHandler` — exigem VS Code;
  ficam para T1.09.
- `OutputChannelLogger` não filtra nível: escreve `debug` sempre. Filtro entra no bootstrap
  (T1.03) ou quando o volume incomodar.

**T1.05 — fechado pelo Story Architect após verificação independente.**

- Entregue: `src/application/messages/webviewMessages.ts` (schemas Zod discriminados, tipos
  inferidos, `parseWebviewMessage`/`parseHostMessage` com `safeParse` e erro legível,
  `serializeHostMessage` validando antes de serializar) e `tests/unit/webviewMessages.test.ts`
  (11 casos).
- Verificado: `typecheck` 0, `lint` 0, `test` **41/41** (4 arquivos).
- Correção do Story Architect: nomes de `it()` tinham mojibake (acentos corrompidos); strings
  corrigidas, testes mantidos verdes.
- **`qwen-implementer` falhou duas vezes em T1.05** por compactação de contexto (12 288) sem
  escrever arquivos. T1.05 foi reatribuída ao `ternary-implementer` (text-only) e concluiu.

**T1.03b — fechado pelo Story Architect após verificação independente.**

- Entregue: `webviewHtml.ts` (puro, sem `vscode`) com `buildWebviewHtml`/`extractAssetPaths`/
  `createNonce`; `StoryWriterViewProvider` que lê `dist/webview/index.html`, resolve assets
  com `asWebviewUri` e injeta HTML com CSP estrita + nonce; `PlaceholderViewProvider` removido.
- Verificado: `typecheck` 0, `lint` 0, `test` **53/53** (5 arquivos), `build` 0.
- Correções do Story Architect: mojibake em comentários/strings corrigido; `cspSource`
  hardcoded como `'vscode-resource:'` trocado por `webview.cspSource` (valor correto da API
  do VS Code, evita CSP quebrada em ambientes web/remote).

**T1.06 — fechado pelo Story Architect após verificação independente.**

- Entregue (em `src/webview/`): `vscode.ts` (wrapper tipado de `acquireVsCodeApi`), `store.ts`
  (Zustand: view/status/erro/schemaVersion), `App.tsx` + 4 views (`Writer/Agents/Models/Context`)
  com estados loading/ready/erro e estado vazio, `main.tsx` lendo `data-view`, validando com Zod,
  ouvindo mensagens do host (`parseHostMessage`) e enviando `ready` + `requestState`.
- `styles.css` refeito com variáveis `--vscode-*` (sem cores fixas), layout responsivo
  (260–1200px), foco visível, `prefers-reduced-motion` e estilos de erro/loading.
- Verificado: `typecheck` 0, `lint` 0, `test` **53/53**, `build` 0.
- Correções do Story Architect: mojibake em strings/comentários de todos os arquivos da webview;
  variáveis CSS corrigidas para nomes reais do VS Code (`--vscode-descriptionForeground`,
  `--vscode-focusBorder`, `--vscode-widget-border`/`--vscode-panel-border`).
- Limitação: validação visual não feita (Inkling é text-only; eu também não avaliei screenshot).
  Roteiro de inspeção manual: abrir a Activity Bar Story Writer, confirmar as 4 views, tema
  claro/escuro, largura 260px, foco por teclado, estado de loading→vazio e ausência de cores fixas.

**T1.07 — fechado pelo Story Architect após verificação independente.**

- Entregue em `src/webview/`: `components/EmptyState.tsx` e shells reais das 4 views (Writer
  com conversa vazia + composer desabilitado; Agents com ação "Novo agente" desabilitada e
  lista informativa; Models com provedores vazios + "Modelo por tarefa" + "Testar conexão"
  desabilitado; Context com Personagens/Lugares/Glossário/Linha do tempo/Worldbuilding).
- Verificado: `typecheck` 0, `lint` 0, `test` **53/53**, `build` 0.
- Correção do Story Architect: mojibake em todos os arquivos novos da webview (acentos/
  símbolos) reescrito; bundle recompilado. Sem cores fixas/hex no CSS.
- Observação: o Inkling reportou shell negado e não reexecutou verificação pós-alteração; a
  verificação foi feita pelo arquiteto.

**T1.08 — fechado pelo Story Architect após verificação independente.**

- Entregue: `contributes.configuration` no `package.json` (`storyWriter.llamaSwap.baseUrl`,
  `requestTimeoutMs`, `logLevel`, `chat.maxFileSizeBytes`), `src/application/config/settings.ts`
  (schema Zod + `DEFAULT_SETTINGS` + `parseSettings` com fallback seguro) e
  `src/extension/config/readSettings.ts` (leitura via `vscode.workspace.getConfiguration`).
- Verificado: `typecheck` 0, `lint` 0, `test` **60/60** (6 arquivos), `build` 0.
- Correção do Story Architect: mojibake em comentários/descrição de setting e teste; corrigido.
- Pendente de integração: `extension.ts`/`container` ainda não consomem `readSettings` (tarefa
  de wiring posterior). `readSettings` sem teste de integração (depende de VS Code).

**T1.09 — fechado pelo Story Architect após verificação independente.**

- Entregue: `.vscode-test.mjs` (config `@vscode/test-cli`), `tests/integration/suite/extension.test.ts`
  (4 testes: extensão presente, ativa, container `storyWriter`, 4 views) e script
  `test:integration` no `package.json`.
- Verificado de fato: `typecheck` 0, `lint` 0, `npm run test` **60/60**, `npm run build` 0,
  `npm run test:integration` **4 passing (229ms, exit 0)** usando VS Code local 1.142.0.
- Correções do Story Architect: mojibake nos arquivos de teste/config; `eslint.config.mjs`
  passou a ignorar `.vscode-test/**` (artefato gerado pelo runner, já no `.gitignore`).
- Limitações: caminho do VS Code hardcoded em `.vscode-test.mjs` (portabilidade local);
  `package.json` teve BOM removido (o `vscode-test` fazia `JSON.parse` bruto e falhava).

**T1.10 — fechado pelo Story Architect (auditoria em 2 passes + verificação independente).**

- Passo 1 (webview/manifesto/empacotamento, auditoria independente do arquiteto): CSP
  `default-src 'none'` + nonce crypto para script/style, sem `unsafe-*`; `connect-src`
  ausente (bloqueado por default-src); `localResourceRoots` limitado a `dist/webview`;
  fallback sem scripts; mensagens validadas com Zod nos dois lados; sem `innerHTML/eval/exec`;
  `untrustedWorkspaces=false`, `virtualWorkspaces=false`; `.vscodeignore` não vaza `src/docs/tools/.env`.
- Passo 2 (`security-reviewer`, verificado contra código): **aprovado com ressalvas**.
  Achados confirmados: `SEC-001 LOW` `errorHandler.ts:37-38` mostra `toError(error).message`
  na UI e loga erro bruto (risco futuro de vazar token/segredo quando provider entrar; falta
  redação); `SEC-002 LOW` `outputChannelLogger.ts:27` serializa `stack` no OutputChannel
  (pode expor caminho absoluto); `SEC-003 INFO` `settings.ts` aceita URL remota (exige
  confirmação ao integrar provider, conforme SECURITY.md §8).
- Achados adicionais do arquiteto: `P1-INFO` `img-src/font-src` permitem `https:`/`data:`
  (superfície de exfiltração se conteúdo não confiável for renderizado no futuro; hoje sem
  HTML não confiável); `P1-INFO` `main.tsx` não checa `event.origin` (mitigado por Zod +
  modelo de webview); `.vscode-test.mjs` contém caminho local absoluto (repo-only, fora do VSIX).
- Decisão: **Fase 1 aprovada com ressalvas**. Bloqueadores para fases seguintes: aplicar
  redação de segredos/paths no logger+errorHandler antes de integrar providers (SEC-001/002);
  endurecer CSP (`connect-src 'none'; img-src ${cspSource} data:; font-src ${cspSource};`) quando
  a UI precisar carregar recursos.

**Correções de segurança aplicadas (pós-T1.10, verificadas):** `src/application/logging/redact.ts`
(redação de segredos/paths) + aplicação no `OutputChannelLogger` e `VsCodeErrorHandler`;
CSP endurecida (`img-src/font-src` sem `https:` amplo, `connect-src 'none'`). Testes:
`redact.test.ts` + ajuste em `webviewHtml.test.ts`. `typecheck/lint/test(66)/build` ok.

**Reorganização da Fase 1 (Story Architect).** T1.06 estava atribuída ao `inkling-ui-specialist`,
que só pode editar `src/webview/**` e `media/**`. O host da Webview (HTML com CSP, nonce e
`asWebviewUri`) é código de `src/extension` e não cabia nessa permissão. Foi criada a tarefa
**T1.03b** para o host, e T1.06 passou a depender de T1.03b + T1.05.

**T1.03 — fechado pelo Story Architect após verificação independente.**

- Entregue: `src/extension/container.ts` com `Container { logger, errors }`, canal único
  `Story Writer` empilhado em `context.subscriptions` (sem `dispose()` próprio), e `activate`
  reescrito registrando as 4 views dentro de `guardError`.
- Verificado: `typecheck`, `lint`, `test` (30), `build` e `npm run package` retornam 0.
- Correção do Story Architect: o `info('Story Writer ativado')` estava **fora** do
  `guardError`, então uma falha de registro ainda registrava "ativado" no log. Movido para
  dentro do bloco protegido.

## Fase 2 — Providers

| ID | Tarefa | Agente | Estado |
| --- | --- | --- | --- |
| T2.01 | `AIProvider` + `ProviderCapabilities` + registry | ternary-implementer | DONE |
| T2.02 | Adapter OpenAI-compatible (base para llama-swap) | ternary-implementer | DONE |
| T2.03 | Adapter LM Studio | ternary-implementer | DONE |
| T2.04 | Adapter Ollama | ternary-implementer | DONE |
| T2.05 | Adapter OpenAI | ternary-implementer | DONE |
| T2.06 | Streaming, timeout, cancelamento, retry | ternary-implementer | DONE |
| T2.07 | SecretStorage + gestão de credenciais | ternary-implementer | DONE |
| T2.08 | Teste de conexão e listagem de modelos na UI | ternary-implementer | DONE |
| T2.09 | Testes de contrato dos adapters (fixtures gravadas) | ternary-implementer | DONE |
| T2.10 | Auditoria de credenciais | security-reviewer | DONE |

## Fase 3 — Autocomplete e rewrite

| ID | Tarefa | Agente | Estado |
| --- | --- | --- | --- |
| T3.01 | Estratégia FIM e fallback de continuação | ternary-implementer | DONE |
| T3.02 | `InlineCompletionItemProvider` + debounce + cancelamento | ternary-implementer | DONE |
| T3.03 | Filtro de sugestões (vazio, repetido, lixo) | qwen-implementer | DONE |
| T3.04 | Presets de reescrita e montagem de prompt | ternary-implementer | DONE |
| T3.05 | Diff + preview + aceite transacional | ternary-implementer | DONE |
| T3.06 | UI de sugestão inline e de diff | inkling-ui-specialist | DONE (fallback mínimo) |
| T3.07 | Testes de autocomplete e rewrite | qwen-implementer | DONE |

## Fase 4 — Agentes literários

| ID | Tarefa | Agente | Estado |
| --- | --- | --- | --- |
| T4.01 | Entidade e regras de agente literário | ternary-implementer | DONE |
| T4.02 | Persistência Markdown + frontmatter (global e projeto) | ternary-implementer | DONE |
| T4.03 | Schemas Zod e validação | qwen-implementer | DONE |
| T4.04 | CRUD na UI | inkling-ui-specialist | DONE |
| T4.05 | Testes de persistência e migração | qwen-implementer | DONE |

## Fase 5 — Chat e Workspace Tools

| ID | Tarefa | Agente | Estado |
| --- | --- | --- | --- |
| T5.01 | `WorkspaceGuard` (path, symlink, tamanho, binário) | ternary-implementer | DONE |
| T5.02 | Ferramentas de leitura | ternary-implementer | DONE (núcleo FS) |
| T5.03 | Ferramentas de escrita com aprovação e preview | ternary-implementer | DONE (núcleo) |
| T5.04 | Loop de tool calling + validação de tool call | ternary-implementer | DONE (núcleo) |
| T5.05 | UI de chat, referências e aprovação | inkling-ui-specialist | DONE (mínimo) |
| T5.06 | Testes de segurança SEC-T01..T15 | qwen-implementer | DONE (mínimo) |
| T5.07 | Auditoria de acesso a arquivos | security-reviewer | DONE (com ressalvas) |

## Fase 6 — Contexto literário

| ID | Tarefa | Agente | Estado |
| --- | --- | --- | --- |
| T6.01 | Entidades: personagem, lugar, glossário, timeline, worldbuilding | ternary-implementer | DONE |
| T6.02 | Context Builder + orçamento de tokens | ternary-implementer | DONE |
| T6.03 | UI de gestão do contexto | inkling-ui-specialist | DONE (mínimo) |
| T6.04 | Testes de orçamento e seleção | qwen-implementer | DONE (coberto por T6.02) |

## Fase 7 — Prompts e histórico

| ID | Tarefa | Agente | Estado |
| --- | --- | --- | --- |
| T7.01 | Biblioteca de prompts com variáveis | ternary-implementer | DONE |
| T7.02 | Histórico de sessões e retenção | ternary-implementer | DONE |
| T7.03 | UI de prompts e histórico | inkling-ui-specialist | DONE (mínimo) |
| T7.04 | Testes de persistência e busca | qwen-implementer | DONE (mínimo) |

## Fase 8 — RAG

| ID | Tarefa | Agente | Estado |
| --- | --- | --- | --- |
| T8.01 | `Retriever` + índice textual incremental | ternary-implementer | DONE (mínimo) |
| T8.02 | Chunking e recuperação por relevância | ternary-implementer | DONE (mínimo) |
| T8.03 | Preparar interface de embeddings e vector store | ternary-implementer | DONE (interface) |
| T8.04 | Testes de recuperação e permissões | qwen-implementer | DONE (mínimo) |

## Fase 9 — Estabilização

| ID | Tarefa | Agente | Estado |
| --- | --- | --- | --- |
| T9.01 | Correções pendentes | qwen-implementer | DONE (mínimo) |
| T9.02 | Revisão visual final | inkling-ui-specialist | DONE (limitado) |
| T9.03 | Auditoria final de segurança | security-reviewer | DONE (ressalvas) |
| T9.04 | Empacotamento VSIX, README, CHANGELOG | Story Architect | DONE (mínimo) |

## Decisões pendentes

1. Modelo padrão do Story Architect (usuário escolhe).
2. Estratégia de diff (implementação própria vs dependência pequena).
3. Se `ternary-…-text` substitui `ternary-…` como implementer (o servidor descreve ~0,9 GB de
   VRAM liberada; não medido).
4. Limite de tamanho de arquivo lido pelo chat (proposta: 1 MB).
5. ~~**Modelo do `security-reviewer`.**~~ **Resolvido (ADR-0008):** `qwen3.8-27b-iq2xxs-text`
   (32 768 tokens). O `qwen3.5-9b-uncensored-q8` (12k) não completava auditoria multi-arquivo
   e fabricou um laudo (SEC-F0-04).
6. **Política de shell.** Trocar "tudo permitido + lista de proibições" por allowlist por
   agente (SEC-F0-02, SEC-F0-03).
7. **`git init`** e remoção do provider global legado `llamacpp` (IDs duplicados no seletor).
