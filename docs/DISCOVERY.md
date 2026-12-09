# DISCOVERY — Relatório da Fase 0

Data: 2026-12-08. Todos os números abaixo vêm de execução real nesta máquina.
Metodologia reproduzível em `tools/probe-llama-swap.mjs`.

## 1. Estado do repositório

- Diretório: `C:\Projetos\Ghost-Writer-VSCode`
- Antes da Fase 0: apenas `MASTER PROMPT - STORY WRITER.md`. Nenhum código.
- Não era repositório Git. `.gitignore` criado; `git init` fica a cargo do usuário.
- Após a Fase 0: configuração do OpenCode, 5 agentes, 7 documentos e 7 ADRs. Nenhum código
  de produto.

## 2. Estado do ambiente

| Item | Valor verificado |
| --- | --- |
| VS Code | 1.142.0 (x64) |
| Node.js | v26.2.0 |
| npm | 11.15.0 |
| Git | 2.54.0.windows.1 |
| OpenCode | v2.4.2 |
| GPU | NVIDIA RTX 3060, 12 288 MiB, driver 610.62 |
| RAM | 34 259 955 712 bytes (≈ 31,9 GiB) |
| llama-swap | `http://127.0.0.1:8080/v1` — `GET /v1/models` → 200 |
| UI web do llama-swap | `http://localhost:8080/ui/` (não é o endpoint de API) |

Configuração global existente: `~/.config/opencode/opencode.jsonc` usa schema V1
(`provider` singular, `npm`, `options`) com dois providers: `lmstudio` e `llamacpp`. O
projeto adiciona o provider V2 `llama-swap`. Ver ADR-0001.

## 3. Validação do llama-swap

| Verificação | Resultado |
| --- | --- |
| `GET /v1/models` | 200, 8 modelos |
| `POST /v1/chat/completions` (não-stream) | 200 |
| `POST /v1/chat/completions` (stream) | 200, SSE válido |
| `POST /v1/completions` com `suffix` | 200, mas sem infill real (ver §5.4) |
| Tool calling | 200, `finish_reason: "tool_calls"`, `tool_calls[].function.name` correto |
| `GET /running` | expõe modelo ativo, estado e comando real do `llama-server` |
| `GET /unload` | 200, descarrega o modelo ativo |
| `POST /unload` | 405 |
| Autenticação | não exigida |
| Descoberta no OpenCode | `opencode models` lista `llama-swap/<id>` para os 8 modelos |
| Config resolvida | `opencode debug config` → `default_agent = story-architect` |
| Agentes resolvidos | `opencode debug agents` → 5 agentes, modelos e permissões corretos |

O servidor usa `--spec-type draft-mtp` em alguns modelos (decodificação especulativa com draft
model), o que aumenta tempo de load e consumo de VRAM.

## 4. Modelos identificados

Todos com `capabilities.function_calling: true` e `supported_parameters: ["tools","tool_choice"]`.

| ID | Contexto (`n_ctx`) | Entrada declarada |
| --- | --- | --- |
| `gemma-4-26b-a4b-it-ud-q2_k_xl` | 32 768 | text |
| `inkling-2-mini-ud-q2_k_xl` | 32 768 | text |
| `qwen3.5-4b-claude-opus-q4` | 32 768 | text, image |
| `qwen3.5-9b-uncensored-q8` | 12 288 | text, image |
| `qwen3.8-27b-iq2xxs` | 32 768 | text, image |
| `qwen3.8-27b-iq2xxs-text` | 32 768 | text |
| `ternary-bonsai-2.5-27b-pq2_0-mtp` | 32 768 | text, image |
| `ternary-bonsai-2.5-27b-pq2_0-mtp-text` | 32 768 | text |

"Declarado" é o que o servidor informa. O que foi **observado em teste** está em §5.

## 5. Capacidades verificadas

### 5.1 Streaming

`stream: true`, `max_tokens: 64`, prompt curto. Tempos em ms, modelo já carregado.

| Modelo | 1º chunk | 1º token de **conteúdo** | Observação |
| --- | --- | --- | --- |
| ternary-bonsai-2.5-27b | 160 | 1 593 | streaming estável |
| qwen3.5-9b-uncensored-q8 | 4 | 6 087 | raciocínio longo antes do texto |
| inkling-2-mini-ud-q2_k_xl | 3 | 3 039 | streaming estável |

O primeiro chunk chega rápido porque carrega `reasoning_content`. Para o produto, o número
relevante é o **primeiro token de conteúdo**.

### 5.2 Tool calling

Prompt pedindo leitura de arquivo com uma função `get_file_content` declarada.

| Modelo | Resultado | `finish_reason` |
| --- | --- | --- |
| ternary-bonsai-2.5-27b | `get_file_content` chamada corretamente | `tool_calls` |
| qwen3.5-9b-uncensored-q8 | `get_file_content` chamada corretamente | `tool_calls` |
| inkling-2-mini-ud-q2_k_xl | `get_file_content` chamada corretamente | `tool_calls` |

### 5.3 Visão

Imagem 160×160 com o dígito **7** em preto sobre branco; pergunta "qual é o dígito?".

| Modelo | HTTP | Resposta | Veredito |
| --- | --- | --- | --- |
| ternary-bonsai-2.5-27b | 200 | `7` | **visão funciona** |
| qwen3.5-9b-uncensored-q8 | 200 | `7` | **visão funciona** |
| inkling-2-mini-ud-q2_k_xl | **500** | `image input is not supported - hint: if this is unexpected, you may need to provide the mmproj` | **sem visão** |

Consequência direta: o Inkling UI Specialist não pode avaliar screenshots. O prompt do agente
já declara essa limitação.

### 5.4 FIM / infill

`POST /v1/completions` com `prompt`, `suffix` e `max_tokens: 120`.

| Modelo | HTTP | Infill real? |
| --- | --- | --- |
| ternary-bonsai-2.5-27b | 200 | **não** |
| qwen3.5-9b-uncensored-q8 | 200 | **não** |
| inkling-2-mini-ud-q2_k_xl | 200 | **não** |

Evidência: com `prompt = "O vento uivava sobre as dunas quando"` e
`suffix = " e ela percebeu que não estava sozinha."`, o ternary devolveu
`" a caravana se despojou do último dia do deserto. ... No horizonte, a cidade se erguia"` —
texto que não encaixa no sufixo. O parâmetro é aceito e ignorado; o servidor fez continuação
simples.

Conclusão: **não presumir FIM**. A Fase 3 deve confirmar via `/props` (tokens de FIM do
template) antes de qualquer implementação, e o autocomplete deve funcionar por continuação
via chat como caminho principal.

### 5.5 Throughput e cold start

`max_tokens: 600`, não-stream, modelo descarregado antes (`GET /unload`).

| Modelo | Load (estimado) | Throughput | Tokens gerados | `finish_reason` | Texto visível |
| --- | --- | --- | --- | --- | --- |
| ternary-bonsai-2.5-27b | ≈ 58 s | 36,3 tok/s | 82 | `stop` | `"O mar é vasto e infinito."` |
| qwen3.5-9b-uncensored-q8 | ≈ 98 s | 32,3 tok/s | 600 | `length` | **vazio** |
| inkling-2-mini-ud-q2_k_xl | ≈ 122 s | 39,7 tok/s | 116 | `stop` | `"O mar guarda segredos profundos sob as ondas leves."` |
| qwen3.8-27b-iq2xxs-text | ≈ 65 s | 32,8 tok/s | 178 | `stop` | `"O mar respira sob a lua."` |

### 5.6 Raciocínio consome o orçamento

Descoberta mais impactante da fase:

- `qwen3.5-9b-uncensored-q8` gastou **600 tokens** em `reasoning_content` (2 038 caracteres) e
  terminou por `length` **sem emitir nenhum caractere de `content`**.
- Com `max_tokens: 64`, os três modelos devolveram `content: ""`.

Nenhum modelo foi observado emitindo texto sem raciocínio prévio. Detalhamento e decisão em
ADR-0007.

## 6. Configuração dos subagents

Criados e resolvidos pelo OpenCode (`opencode debug agents`):

| Agente | `mode` | Modelo resolvido | Escrita | Shell |
| --- | --- | --- | --- | --- |
| `story-architect` | primary | — (usuário escolhe) | total | total, `ask` em push/remove |
| `ternary-implementer` | subagent | `llama-swap/ternary-bonsai-2.5-27b-pq2_0-mtp` | total | total, `ask` em push/publish/remove |
| `qwen-implementer` | subagent | `llama-swap/qwen3.5-9b-uncensored-q8` | total | total, `ask` em push/publish/remove |
| `inkling-ui-specialist` | subagent | `llama-swap/inkling-2-mini-ud-q2_k_xl` | só `src/webview/**`, `media/**` | só build/test/typecheck |
| `security-reviewer` | subagent | `llama-swap/qwen3.8-27b-iq2xxs-text` | negada | negado |

Delegação: `story-architect` pode acionar apenas os quatro subagents acima; os subagents têm
`subagent: "*" → deny`.

**Teste real de delegação (executado):** uma tarefa somente leitura foi delegada ao
`qwen-implementer`. Ele leu `AGENTS.md` e `docs/SECURITY.md`, não criou nem modificou arquivos
e reportou as 10 seções exigidas. As três informações pedidas foram conferidas
independentemente pelo arquiteto e estavam corretas (título H1, 12 regras, 15 IDs `SEC-Txx`).
A cadeia agente → modelo → permissões → ferramentas funciona.

## 7. Limitações encontradas

1. **Inkling não tem visão.** Avaliação de screenshot pelo agente é impossível; ele entrega
   roteiro de inspeção para o arquiteto executar.
2. **Raciocínio consome orçamento.** Respostas curtas exigem teto generoso; autocomplete com
   modelo de raciocínio é lento por natureza.
3. **`qwen3.5-9b` tem 12 288 tokens de contexto** e gastou 600 só raciocinando. Tarefas
   delimitadas, leitura seletiva obrigatória.
4. **Sem FIM real** no endpoint atual.
5. **Cold start alto**: 58 s a 122 s por modelo. Primeira interação após troca é lenta.
6. **Uma geração por vez**: `--parallel 1` no llama-server; requisições concorrentes enfileiram.
7. **`external_directory: deny`** no `opencode.jsonc` bloqueia o próprio arquiteto de ler
   arquivos fora do projeto (ex.: diretório temporário). É intencional; scripts auxiliares
   ficam dentro do workspace.
8. `GET /running` mostrou um modelo preso em `starting` por mais de 8 minutos (gemma com draft
   MTP); `GET /unload` resolveu.
9. **`security-reviewer` precisou de troca de modelo.** Uma auditoria sobre 5 documentos
   estourou o contexto de 12 288 tokens e falhou na própria compactação; numa segunda
   tentativa o `qwen3.5-9b-uncensored-q8` fabricou o conteúdo dos arquivos (SEC-F0-04).
   Aprovado pelo usuário: o agente passou a usar `qwen3.8-27b-iq2xxs-text` (32 768, validado
   com 32,8 tok/s, tool calling e 2,7 s até o primeiro token de conteúdo).

## 8. Arquitetura proposta

Clean Architecture em quatro camadas, dependência apontando para dentro:

```text
presentation (src/extension, src/webview)
  → application (use cases, services, ports)
    → domain (entidades, regras, contratos)
infrastructure (providers, workspace, persistence, security, indexing) → domain
```

Detalhes em [`ARCHITECTURE.md`](ARCHITECTURE.md). Decisões em [`ADR/`](ADR/).

## 9. Estrutura de diretórios

Criada nesta fase:

```text
.opencode/agents/   5 agentes de desenvolvimento
docs/               documentação + ADR/ (8 decisões)
tools/              sonda de capacidades reproduzível
AGENTS.md           regras do repositório
opencode.jsonc      provider llama-swap (schema V2)
README.md · CHANGELOG.md · .gitignore
```

Prevista para a Fase 1 (ainda não criada): `src/{extension,domain,application,infrastructure,webview}`,
`tests/{unit,integration,security,fixtures,e2e}`, `media/`, `package.json`, `tsconfig.json`,
`esbuild.js`, `vite.config.ts`, `vitest.config.ts`.

## 10. Contratos principais

Definidos em `ARCHITECTURE.md` §4:

- `AIProvider` com `validateConnection`, `listModels`, `capabilities(modelId)`, `chat`,
  `complete`, e `infill`/`embed` **opcionais**.
- `ProviderCapabilities` por modelo: `chat`, `streaming`, `tools`, `fim`, `structuredJson`,
  `vision`, `embeddings`. Desconhecido = `false`/`null` (ADR-0003).
- Mensagens Webview: união discriminada validada com Zod nas duas direções.
- Workspace Tools separadas em leitura e escrita; escrita exige aprovação com preview.

## 11. Estratégia de testes

| Nível | Ferramenta | Escopo |
| --- | --- | --- |
| Unitário | Vitest | domínio, use cases, schemas, contexto, prompts, permissões |
| Integração | VS Code Test Runner | ativação, commands, views, Webview, streaming, autocomplete |
| Segurança | Vitest | matriz SEC-T01..T15 de `SECURITY.md` |
| Contrato de provedor | Vitest + fixtures gravadas | adapters, sem depender do llama-swap em CI |
| E2E | manual assistido no MVP | fluxo de escrita completo |

Meta: ≥ 80 % em domínio e use cases. `typecheck`, `lint`, `test` e `build` obrigatórios antes
de aprovar qualquer fase.

## 12. Estratégia de segurança

Resumo de `SECURITY.md`:

- Autorização centralizada de caminho (`realpath`, symlink, tamanho, binário) — nunca confiar
  no modelo.
- Conteúdo de documento e resultado de ferramenta são **dados**, não instruções.
- Webview com CSP estrita, sem Node, sem `connect-src`, mensagens validadas com Zod.
- Credenciais apenas em `SecretStorage`; redação obrigatória em logs.
- Escrita sempre com aprovação e verificação de versão do documento.
- Exclusão de arquivos e terminal ficam fora do MVP.

Auditoria da Fase 0 em [`SECURITY_AUDIT_FASE0.md`](SECURITY_AUDIT_FASE0.md): 2 HIGH (1
corrigido), 2 MEDIUM abertos, 2 INFORMATIONAL. Veredito: aprovado com ressalvas.

## 13. Plano multiagente

Hierarquia, permissões e Task Contract em [`MULTI_AGENT.md`](MULTI_AGENT.md).
Uma geração local por vez; paralelismo só entre tarefas sem conflito de arquivo e com custo de
modelo compatível.

## 14. Roadmap

Fases 0–9 em [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md). A Fase 0 foi validada pelo
usuário em 2026-12-08; a Fase 1 está autorizada.

## 15. Decisões pendentes

1. **Modelo do Story Architect** — o usuário escolhe no OpenCode (não fixado por design).
2. **`git init`** — o diretório ainda não é repositório Git.
3. **Ternary com ou sem visão** — o servidor descreve `ternary-…-text` como liberando
   ~0,9 GB de VRAM por não carregar o mmproj (descrição do modelo, não medido aqui). O agente
   não usa imagem. Trocar reduz pressão de memória; exige aprovação e medição.
4. **Raciocínio desativável?** — investigar `reasoning_budget`/template do llama.cpp para o
   `qwen3.5-9b`, que hoje não emite texto com 600 tokens.
5. **Estratégia de diff** na reescrita (implementação própria vs dependência pequena).
6. **Limite de arquivo lido pelo chat** (proposta: 1 MB).
7. **Provider global legado** `llamacpp` — remover para eliminar IDs duplicados no seletor.
