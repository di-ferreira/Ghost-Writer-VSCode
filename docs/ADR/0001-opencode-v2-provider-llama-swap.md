# ADR-0001 — Configuração do OpenCode em schema V2 com provider `llama-swap`

- Status: aceito
- Data: 2026-12-08

## Contexto

O prompt mestre propõe `opencode.jsonc` com as chaves `providers` (plural), `package` e
`settings.baseURL`, e agentes referenciando `llama-swap/<modelo>`.

O ambiente real roda OpenCode **v2.4.2**. A configuração global existente
(`~/.config/opencode/opencode.jsonc`) usa o schema V1 (`provider` singular, `npm`, `options`),
que o V2 ainda aceita como compatibilidade, mas está depreciado.

## Decisão

1. O projeto usa `opencode.jsonc` próprio com o schema **V2**: `providers`, `package`,
   `settings`, `models`.
2. O provider do projeto é `llama-swap`, apontando para `http://127.0.0.1:8080/v1`.
3. Agentes referenciam modelos como `llama-swap/<id-exato>`.
4. O provider global legado `llamacpp` (V1) permanece intacto; é duplicata funcional e pode ser
   removido pelo usuário depois.
5. Frontmatter de agente usa os campos V2 (`mode`, `model`, `permissions` como lista). Campos
   V1 como `permission` (singular) e `tools` não são usados.

## Consequências

- IDs de modelo aparecem duas vezes em `/models` (uma por provider) enquanto o provider global
  legado existir. Documentado em `docs/PROVIDERS.md`.
- Se o OpenCode mudar o schema, apenas `opencode.jsonc` precisa de ajuste.
