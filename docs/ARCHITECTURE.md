# ARCHITECTURE — Story Writer

Status: proposta aprovada para a Fase 0 (Discovery). Revisar na Fase 1.

## 1. Princípios

1. O VS Code é o editor. A extensão se integra a ele; não cria editor próprio.
2. Clean Architecture: dependências apontam para dentro. `domain` não conhece VS Code, React
   nem SDK de provedor.
3. Contratos explícitos e validados em runtime nas bordas.
4. Capacidades de modelo são **descobertas**, nunca presumidas.
5. Nenhum provedor é obrigatório.
6. Segurança e privacidade são fundação, não fase final.

## 2. Camadas

```text
┌──────────────────────────────────────────────────────────────┐
│ Presentation                                                 │
│  src/extension/  (activation, commands, views, statusbar)     │
│  src/webview/    (React + Zustand + Vite)                    │
└───────────────────────────┬──────────────────────────────────┘
                            │ mensagens tipadas (Zod)
┌───────────────────────────▼──────────────────────────────────┐
│ Application                                                  │
│  use cases · services · orquestração · ports (interfaces)    │
└───────────────────────────┬──────────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────────┐
│ Domain                                                       │
│  entidades · value objects · regras · contratos puros        │
└───────────────────────────▲──────────────────────────────────┘
                            │ implementa ports
┌───────────────────────────┴──────────────────────────────────┐
│ Infrastructure                                               │
│  providers · workspace · persistence · security · indexing   │
└──────────────────────────────────────────────────────────────┘
```

Regra de dependência: `presentation → application → domain`; `infrastructure → domain`.
Nunca `domain → infrastructure`.

## 3. Módulos

| Módulo | Camada | Responsabilidade |
| --- | --- | --- |
| `domain/manuscript` | Domain | Obra, capítulos, seções, metadados de formato |
| `domain/literary-context` | Domain | Personagens, lugares, glossário, linha do tempo, worldbuilding |
| `domain/agents` | Domain | Agente literário, instruções, permissões, escopo |
| `domain/prompts` | Domain | Prompt, categoria, variáveis |
| `domain/chat` | Domain | Mensagem, sessão, referência de arquivo |
| `domain/providers` | Domain | Ports e tipos de capacidade de IA |
| `application/autocomplete` | Application | Estratégia de sugestão inline, debounce, cancelamento |
| `application/rewrite` | Application | Presets de reescrita, geração de diff, aplicação transacional |
| `application/chat` | Application | Loop de conversa, orquestração de ferramentas |
| `application/context` | Application | Context Builder, orçamento de tokens, seleção de trechos |
| `application/history` | Application | Persistência de sessões e auditoria local |
| `infrastructure/providers` | Infrastructure | Adapters LM Studio, Ollama, OpenAI, OpenAI-compatible |
| `infrastructure/workspace` | Infrastructure | Guard de caminho, leitura/escrita autorizada, busca textual |
| `infrastructure/persistence` | Infrastructure | JSON e Markdown com frontmatter YAML |
| `infrastructure/security` | Infrastructure | Redação de segredos, validação de payload |
| `infrastructure/indexing` | Infrastructure | Índice textual incremental; base para RAG |
| `extension` | Presentation | Ativação, comandos, views, Webview host |
| `webview` | Presentation | UI React |

## 4. Contratos principais

### 4.1 Provedor de IA

Capacidades são por **modelo**, não por provedor: um mesmo endpoint pode servir modelos com
visão, sem visão, com FIM ou sem FIM.

```ts
export type ProviderKind = 'lmstudio' | 'ollama' | 'openai' | 'openai-compatible';

export interface ModelRef {
  readonly providerId: string;
  readonly modelId: string;
}

export interface ProviderCapabilities {
  readonly chat: boolean;
  readonly streaming: boolean;
  readonly tools: boolean;
  /** null quando o modelo não expõe infill/FIM. */
  readonly fim: 'suffix' | 'native' | null;
  readonly structuredJson: 'native' | 'prompted' | null;
  readonly vision: boolean;
  readonly embeddings: boolean;
}

export interface ModelInfo {
  readonly ref: ModelRef;
  readonly displayName: string;
  readonly contextLength: number | null;
  readonly maxOutput: number | null;
  readonly capabilities: ProviderCapabilities;
}

export interface ChatMessage {
  readonly role: 'system' | 'user' | 'assistant' | 'tool';
  readonly content: string;
  readonly toolCallId?: string;
  readonly toolCalls?: readonly ToolCall[];
}

export interface ChatRequest {
  readonly model: ModelRef;
  readonly messages: readonly ChatMessage[];
  readonly tools?: readonly ToolDefinition[];
  readonly temperature?: number;
  readonly maxOutputTokens?: number;
  readonly responseFormat?: 'text' | 'json';
}

export interface ChatChunk {
  readonly type: 'text' | 'reasoning' | 'tool-call' | 'usage' | 'done';
  readonly text?: string;
  readonly toolCall?: ToolCall;
  readonly usage?: TokenUsage;
}

export interface ConnectionResult {
  readonly ok: boolean;
  readonly latencyMs: number;
  readonly message: string;
  readonly modelsFound?: number;
}

export interface AIProvider {
  readonly id: string;
  readonly kind: ProviderKind;
  readonly name: string;

  validateConnection(signal?: AbortSignal): Promise<ConnectionResult>;
  listModels(signal?: AbortSignal): Promise<ModelInfo[]>;
  capabilities(modelId: string): ProviderCapabilities;

  chat(request: ChatRequest, signal?: AbortSignal): AsyncIterable<ChatChunk>;
  complete(request: CompletionRequest, signal?: AbortSignal): Promise<CompletionResult>;

  /** Opcional: só existe quando `capabilities().fim !== null`. */
  infill?(request: InfillRequest, signal?: AbortSignal): Promise<InfillResult>;
  embed?(request: EmbedRequest, signal?: AbortSignal): Promise<EmbedResult>;
}
```

`infill` e `embed` são opcionais por design: endpoints OpenAI-compatible não garantem FIM nem
embeddings. O código consumidor **deve** checar a capacidade antes de chamar.

### 4.2 Mensagens Webview

Contrato discriminado por `type`, validado com Zod nas duas direções. Nenhum handler aceita
payload não validado. Ver `docs/SECURITY.md` §5.

### 4.3 Workspace Tools

Separadas em leitura e escrita. Escrita exige aprovação com preview.

| Ferramenta | Tipo | Aprovação |
| --- | --- | --- |
| `list_files` | leitura | conforme config |
| `read_file` | leitura | conforme config |
| `search_files` | leitura | conforme config |
| `get_active_file` | leitura | sim |
| `get_selection` | leitura | sim |
| `get_project_context` | leitura | conforme config |
| `create_file` | escrita | obrigatória |
| `edit_file` | escrita | obrigatória |
| `rename_file` | escrita | obrigatória |

Exclusão de arquivo está fora do MVP. Nenhuma ferramenta executa terminal no MVP.

## 5. Fluxos

### 5.1 Autocomplete inline

```text
editor event → debounce → cancelamento da requisição anterior
  → Context Builder (trecho anterior/posterior + contexto literário selecionado)
  → orçamento de tokens → provider (fim | chat)
  → filtro de sugestão (vazia, repetitiva, contém lixo)
  → InlineCompletionItem
```

Regras: nunca aceitar automaticamente; descartar sugestão que duplique o texto anterior;
respeitar `AbortSignal`; nada de chamada em arquivo não literário.

### 5.2 Reescrita

```text
seleção → valida versão do documento (hash do texto selecionado)
  → preset de reescrita → provider
  → diff calculado localmente → preview na Webview
  → aceitar (WorkspaceEdit com verificação de versão) | rejeitar | regenerar
```

Nunca substituir texto automaticamente. Se o documento mudou entre preview e aceite, abortar
e avisar.

### 5.3 Chat com contexto

```text
mensagem → agente ativo + modelo ativo
  → monta system prompt (agente) + contexto literário selecionado + trechos recuperados
  → loop: modelo pede ferramenta → autorização → executa → devolve resultado como dado
  → resposta com referências reais (arquivo + linha)
```

Conteúdo de documento é **dado não confiável**: nunca entra na parte de instruções.

## 6. Estrutura de diretórios

```text
story-writer/
├── .opencode/agents/          # agentes de desenvolvimento (este projeto)
├── docs/                      # documentação e ADRs
├── media/                     # ícones e assets
├── src/
│   ├── extension/             # Presentation (extension host)
│   ├── domain/
│   ├── application/
│   ├── infrastructure/
│   └── webview/               # Presentation (React)
├── tests/{unit,integration,security,fixtures,e2e}/
├── AGENTS.md
├── opencode.jsonc
├── package.json
├── tsconfig.json
├── esbuild.js
├── vite.config.ts
└── vitest.config.ts
```

## 7. Dados do usuário (`.writer-ai/`)

```text
.writer-ai/
├── config.json                # config do projeto (sem segredos)
├── agents/                    # agentes literários do projeto (.md + frontmatter)
├── prompts/                   # biblioteca de prompts do projeto
├── context/
│   ├── project.md
│   ├── style-guide.md
│   ├── glossary.md
│   ├── timeline.md
│   ├── summaries/
│   ├── characters/
│   ├── locations/
│   └── worldbuilding/
└── sessions/                  # histórico de conversas (JSON)
```

Credenciais ficam **apenas** em `SecretStorage` do VS Code, nunca em `.writer-ai/`.

## 8. Riscos arquiteturais

| Risco | Impacto | Mitigação |
| --- | --- | --- |
| Endpoint sem FIM | autocomplete degradado | fallback para chat-completion de continuação + aviso na UI |
| Contexto 12k do `qwen3.5-9b` | tarefas grandes falham | reservar esse modelo para tarefas delimitadas |
| Swapping de modelos no llama-swap | latência alta e timeout | fila de uma geração por vez; timeouts longos; cache de modelo ativo |
| Modelos locais pequenos erram tool calls | chat instável | validação de tool call com Zod + fallback textual |
| Conteúdo do manuscrito é hostil | prompt injection | separação instrução/dado + permissões fora do modelo |

## 9. Decisões pendentes

- Formato do índice textual e se o MVP usa índice em memória ou arquivo.
- Estratégia de diff: `diff` próprio ou dependência pequena.
- Se a Webview usa um único bundle ou code-splitting por view.
