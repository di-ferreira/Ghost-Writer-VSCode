# ADR-0007 — Modelos locais emitem raciocínio antes do texto: orçamento de saída é crítico

- Status: aceito
- Data: 2026-12-08

## Contexto

Teste direto no llama-swap, com os três modelos atribuídos aos subagents, revelou que todos
respondem no campo `reasoning_content` antes de produzir `content`.

Exemplo medido (`max_tokens: 64`, streaming):

```json
{
  "model": "ternary-bonsai-2.5-27b-pq2_0-mtp",
  "choices": [{ "finish_reason": "length", "message": { "content": "", "reasoning_content": "..." } }]
}
```

Com orçamento pequeno, **o modelo consome todos os tokens raciocinando e não emite texto
visível**. O mesmo acontece com `qwen3.5-9b-uncensored-q8` e `inkling-2-mini-ud-q2_k_xl`.
Chamadas com tools terminam com `finish_reason: "tool_calls"` e funcionam normalmente.

Com `max_tokens: 600`, o `qwen3.5-9b-uncensored-q8` gastou os 600 tokens em
`reasoning_content` (2 038 caracteres) e terminou por `length` **sem nenhum caractere de
`content`**. O raciocínio dele não tem limite prático observável para prompts triviais.

## Decisão

1. `maxOutputTokens` nunca é tratado como "tamanho da resposta". É um teto que inclui
   raciocínio. O orçamento é calculado como `reservaDeRaciocinio + tamanhoEsperado`.
2. Orçamentos iniciais por tarefa (ajustáveis em configuração):

   | Tarefa | `maxOutputTokens` | Racional |
   | --- | --- | --- |
   | Autocomplete | 512 | continuação curta + raciocínio |
   | Reescrita | 2 048 | trecho + raciocínio |
   | Chat | 4 096 | resposta + tools |
   | Análise de contexto | 1 024 | resumo curto |

3. A UI de chat **exibe o raciocínio** em bloco recolhível, separado do texto. Nunca mistura
   `reasoning_content` com `content`.
4. Autocomplete não deve depender de modelo de raciocínio. Preferência:
   FIM nativo → modelo não-reasoning → modelo de raciocínio com debounce maior e aviso.
   Se o melhor disponível for de raciocínio, a latência é medida e reportada ao usuário.
5. `finish_reason: "length"` com `content` vazio é tratado como falha explícita
   ("modelo esgotou o orçamento raciocinando"), nunca como sugestão vazia silenciosa.
6. O adapter normaliza `reasoning_content` para `ChatChunk.type === 'reasoning'`.

## Consequências

- Sugestões inline podem ficar lentas com estes modelos; isso é uma limitação do modelo, não
  da arquitetura. O produto precisa deixar isso visível.
- O orçamento de tokens do Context Builder precisa descontar a reserva de raciocínio antes de
  montar o prompt (especialmente no modelo de 12 288 tokens).
- Teste de aceitação da Fase 3 deve medir tempo até o **primeiro token de conteúdo**, não até
  o primeiro chunk.
