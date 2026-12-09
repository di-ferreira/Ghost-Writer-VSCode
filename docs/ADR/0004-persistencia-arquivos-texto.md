# ADR-0004 — Persistência em arquivos texto no workspace (`.writer-ai/`)

- Status: aceito
- Data: 2026-12-08

## Contexto

O autor precisa versionar o projeto com Git. Contexto literário, agentes, prompts e sessões
precisam ser legíveis e editáveis fora da extensão.

## Decisão

Todo estado do projeto vive em `.writer-ai/` como texto:

- `config.json` — configuração do projeto (JSON validado com Zod, sem segredos).
- `agents/<slug>.md` — agente literário, Markdown com frontmatter YAML.
- `prompts/<slug>.md` — prompt, Markdown com frontmatter YAML.
- `context/**` — Markdown (obra, estilo, glossário, linha do tempo, personagens, lugares,
  worldbuilding, resumos).
- `sessions/<id>.json` — histórico de conversas.

Configuração **global** (fora do projeto) usa `globalStorageUri` da extensão.
Credenciais usam **apenas** `SecretStorage`.

Regras:

1. Escrita sempre atômica: arquivo temporário + rename.
2. Escrita sempre validada antes de gravar (Zod + frontmatter parseado).
3. Frontmatter desconhecido é preservado, não descartado.
4. Formato tem `schemaVersion` para migração.
5. Nunca gravar segredo em `.writer-ai/`.

## Consequências

- Diff legível no Git; o autor pode editar à mão.
- Concorrência: a extensão relê o arquivo antes de gravar e aborta em conflito.
- Migração de schema é responsabilidade de `infrastructure/persistence/migrations`.
