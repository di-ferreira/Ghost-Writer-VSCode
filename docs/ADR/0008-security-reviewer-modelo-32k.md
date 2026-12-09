# ADR-0008 — Security Reviewer passa a usar modelo de 32k

- Status: aceito
- Data: 2026-12-08
- Substitui parcialmente: distribuição de modelos da Fase 0 (§8.2 do prompt mestre)

## Contexto

O `security-reviewer` foi configurado com `qwen3.5-9b-uncensored-q8` (contexto 12 288). Duas
execuções reais falharam:

1. Auditoria de 5 documentos: estourou o contexto e quebrou na compactação
   (`Compaction summary reached the output token limit`).
2. Auditoria de 2 arquivos: **fabricou** o frontmatter, reportando campos inexistentes
   (`write: /src/ui/*`, `read-only: workspace`) — ver SEC-F0-04.

Um revisor que não lê o que diz ter lido não serve como aprovador.

## Decisão

O `security-reviewer` usa `llama-swap/qwen3.8-27b-iq2xxs-text`:

- Contexto 32 768 (2,7× o anterior).
- Text-only: o papel não usa imagem, então o mmproj é desperdício de VRAM.
- Família diferente do `ternary-implementer`, preservando independência da auditoria.
- Validado antes da troca: geração OK (32,8 tok/s), `finish_reason: stop`, streaming com
  primeiro token de conteúdo em 2 741 ms, tool calling retornando
  `read_file({"path":"AGENTS.md"})` com `finish_reason: tool_calls`.

## Consequências

- `AGENTS.md`, `docs/MULTI_AGENT.md`, `docs/PROVIDERS.md` e `docs/DISCOVERY.md` atualizados.
- O `qwen3.5-9b-uncensored-q8` continua responsável apenas por tarefas delimitadas.
- Cold start de ~65 s para o revisor; auditorias devem ser agendadas, não interativas.
- Continua valendo a regra: laudo de subagent não é evidência. O arquiteto confere ao menos um
  trecho citado.
