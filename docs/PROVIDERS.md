# PROVIDERS — Story Writer

Provedores de IA suportados e capacidades **verificadas** no ambiente local.
Nada aqui é inferido pelo nome do modelo: cada linha tem origem declarada.

## 1. Arquitetura de adapters

| Adapter | `ProviderKind` | Endpoint padrão | Estado |
| --- | --- | --- | --- |
| OpenAI-compatible | `openai-compatible` | configurável | Fase 2 |
| llama-swap | `openai-compatible` | `http://127.0.0.1:8080/v1` | **validado na Fase 0** |
| LM Studio | `lmstudio` | `http://127.0.0.1:1234/v1` | Fase 2 |
| Ollama | `ollama` | `http://127.0.0.1:11434/v1` | Fase 2 |
| OpenAI | `openai` | `https://api.openai.com/v1` | Fase 2 |

llama-swap é um proxy OpenAI-compatible, portanto usa o mesmo adapter com `baseURL` diferente.
Capacidades são por modelo (ADR-0003).

## 2. Configuração no OpenCode

`opencode.jsonc` define o provider `llama-swap` (schema V2) e o projeto é validado com:

```bash
opencode debug config      # confirma default_agent e provider
opencode models            # confirma llama-swap/<id>
opencode debug agents      # confirma os 5 agentes e seus modelos
```

O provider global legado `llamacpp` (schema V1) continua em
`~/.config/opencode/opencode.jsonc` apontando para o mesmo endpoint. Efeito: cada modelo
aparece duas vezes no seletor. É duplicata de migração, não um segundo servidor.

## 3. Catálogo descoberto

`GET http://127.0.0.1:8080/v1/models` → 8 modelos, todos com `function_calling: true`.

| ID | Nome | Contexto | Entrada | Observação |
| --- | --- | --- | --- | --- |
| `ternary-bonsai-2.5-27b-pq2_0-mtp` | Ternary Bonsai 2.5 27B | 32 768 | texto + imagem | reasoning + MTP |
| `ternary-bonsai-2.5-27b-pq2_0-mtp-text` | idem, text-only | 32 768 | texto | sem mmproj |
| `qwen3.5-9b-uncensored-q8` | Qwen 3.5 9B Uncensored | 12 288 | texto + imagem | contexto curto |
| `inkling-2-mini-ud-q2_k_xl` | Inkling 2 Mini | 32 768 | texto | **sem visão** |
| `gemma-4-26b-a4b-it-ud-q2_k_xl` | Gemma 4 26B | 32 768 | texto | MoE 4B ativo |
| `qwen3.5-4b-claude-opus-q4` | Qwen 3.5 4B | 32 768 | texto + imagem | rápido |
| `qwen3.8-27b-iq2xxs` | Qwen 3.8 27B | 32 768 | texto + imagem | — |
| `qwen3.8-27b-iq2xxs-text` | idem, text-only | 32 768 | texto | sem mmproj |

O `context_length` acima é o que o servidor declara (`n_ctx`), não uma suposição.

## 4. Atribuição por função

| Função | Modelo | Justificativa |
| --- | --- | --- |
| Story Architect | escolhido pelo usuário | raciocínio arquitetural |
| Implementação complexa | `ternary-bonsai-2.5-27b-pq2_0-mtp` | maior modelo com tools |
| Tarefas delimitadas / testes | `qwen3.5-9b-uncensored-q8` | rápido, mas 12k de contexto |
| UI / UX | `inkling-2-mini-ud-q2_k_xl` | 32k, mas sem visão |
| Auditoria de segurança | `qwen3.8-27b-iq2xxs-text` | 32k e independência do modelo implementador |

## 5. Operação do llama-swap

- Modelos carregam sob demanda; a primeira chamada de um modelo frio inclui o tempo de load do
  GGUF (dezenas de segundos a minutos; alguns modelos com draft MTP levam vários minutos).
- `GET /running` mostra o modelo ativo e o comando real do `llama-server`.
- `GET /unload` descarrega o modelo ativo (usado para liberar VRAM e evitar fila).
- `POST /unload` retorna 405.
- O servidor usa `--spec-type draft-mtp` em alguns modelos (decodificação especulativa), o que
  aumenta o tempo de load e o consumo de VRAM.
- VRAM: RTX 3060 12 GB. Com 32 GB de RAM, o offload de camadas para CPU é inevitável em
  modelos de 27B com mmproj.

## 6. Implicações para o produto

1. **Timeout**: requisições a modelo frio podem levar minutos. `headerTimeout` e
   `chunkTimeout` do provider estão em 600 000 ms no `opencode.jsonc`.
2. **Concorrência**: uma geração por vez. Requisições paralelas a modelos diferentes forçam
   swapping e degradam tudo.
3. **Contexto curto**: `qwen3.5-9b-uncensored-q8` (12 288) exige tarefas pequenas e leitura
   seletiva de arquivos.
4. **Visão**: só use imagem com modelos cujo `/v1/models` declara `image` e que responderam
   corretamente ao teste de dígito. Inkling falhou com HTTP 500.
5. **Autocomplete**: exige modelo rápido e não-reasoning, ou FIM. Ver seção 7.

## 7. Resultados de validação

Ver `docs/DISCOVERY.md` para as tabelas completas de teste (streaming, tools, visão, FIM,
latência e throughput), com comandos e saídas.

## 8. Segurança de credenciais

- Nenhuma credencial é necessária para o llama-swap local.
- Se um endpoint exigir chave, ela vai para `vscode.SecretStorage`, nunca para
  `opencode.jsonc`, `.writer-ai/` ou logs.
- No OpenCode, usar `{env:VARIAVEL}` em vez de valor literal.
