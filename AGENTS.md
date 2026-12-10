# AGENTS.md — Story Writer

Instruções do repositório para o OpenCode e todos os agentes que trabalham neste projeto.

## O produto

**Story Writer** é uma extensão do Visual Studio Code para escrita literária assistida por IA:
autocomplete literário, reescrita, agentes literários configuráveis pelo usuário, chat com
contexto do projeto, contexto literário estruturado (personagens, lugares, glossário, linha do
tempo, worldbuilding), biblioteca de prompts, histórico e base para RAG.

O VS Code continua sendo o editor. O Story Writer não cria editor de texto próprio.

## Estado atual

Fase **0 — Discovery**. Não existe código de produto ainda. Não implemente funcionalidades
antes da validação do Discovery pelo usuário.

Leia antes de agir:

- `docs/IMPLEMENTATION_PLAN.md` — fase atual, tarefas e status.
- `docs/ARCHITECTURE.md` — camadas, módulos e contratos.
- `docs/MULTI_AGENT.md` — hierarquia, modelos e protocolo de delegação.
- `docs/SECURITY.md` — modelo de segurança obrigatório.
- `docs/TOOLCHAIN.md` — versões fixadas e restrições de compatibilidade.
- `docs/ADR/` — decisões já tomadas.

## Hierarquia

`story-architect` (primary, modelo escolhido pelo usuário) orquestra. Os subagents executam:

| Agente | Modelo | Papel |
| --- | --- | --- |
| `ternary-implementer` | `llama-swap/ternary-bonsai-2.5-27b-pq2_0-mtp` | módulos complexos, integrações, persistência |
| `qwen-implementer` | `llama-swap/qwen3.5-9b-defiant-fable-heretic-mtp` | tarefas delimitadas, schemas, testes, bugs |
| `inkling-ui-specialist` | `llama-swap/inkling-2-mini-ud-q2_k_xl` | React, CSS, UX, estados visuais |
| `security-reviewer` | `llama-swap/qwen3.8-27b-iq2xxs-text` | auditoria somente leitura |

Subagents **não** delegam para outros subagents. Só o Story Architect distribui trabalho.

## Regras para todos os agentes

1. Não modifique arquivos fora do escopo da tarefa.
2. Não altere contratos arquiteturais sem autorização do Story Architect.
3. Não crie dependências sem justificativa aprovada.
4. Não ignore nem pule testes.
5. Nunca invente resultados, saídas de comando, capacidades de modelo ou benchmarks.
6. Nunca afirme ter feito avaliação visual de imagem sem ter recebido a imagem.
7. Não execute ação destrutiva sem autorização.
8. Não exponha credenciais, tokens ou conteúdo de arquivos sensíveis.
9. Não edite simultaneamente arquivos de outro agente sem coordenação.
10. Documente decisões relevantes em `docs/ADR/`.
11. Respeite os critérios de aceitação do Task Contract.
12. Comunique limitações técnicas em vez de contorná-las silenciosamente.

## Convenções de código

- TypeScript `strict`. `any` só com justificativa em comentário.
- Identificadores, nomes de arquivo e mensagens de commit em inglês; documentação e
  comunicação em português.
- Clean Architecture: `src/domain` não importa `vscode`, React nem SDK de provedor.
- Chamadas a provedores de IA apenas em `src/infrastructure/providers/`.
- Validação runtime com Zod em toda borda (mensagens da Webview, config, arquivos, respostas de LLM).
- Testes com Vitest em `tests/unit`; integração com VS Code Test Runner em `tests/integration`.

## Comandos (a partir da Fase 1)

```bash
npm run typecheck     # tsc --noEmit
npm run lint          # eslint
npm run test          # vitest run
npm run build         # esbuild (extensão) + vite (webview)
npm run package       # vsce package
```

## Ambiente

- Windows, VS Code 1.142.0, Node 26.2.0, OpenCode 2.4.2.
- llama-swap em `http://127.0.0.1:8080/v1` (API) — a UI web é `http://localhost:8080/ui/`.
- GPU RTX 3060 12 GB, 32 GB RAM: **uma geração local por vez** por padrão.
- Modelos são carregados/descarregados sob demanda; a primeira chamada a um modelo frio
  inclui o tempo de load do GGUF.

## Segurança do produto (não confundir com permissões do OpenCode)

Permissões de ferramenta do OpenCode não são fronteira de segurança da extensão. O Story
Writer implementa suas próprias regras de autorização de workspace, independentemente.
Ver `docs/SECURITY.md`.
