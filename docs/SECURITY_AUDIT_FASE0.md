# Auditoria de segurança — Fase 0

Data: 2026-12-08. Escopo: modelo de permissões do desenvolvimento multiagente
(`opencode.jsonc`, `.opencode/agents/*.md`) e o modelo de segurança do produto
(`docs/SECURITY.md`).

> **Nota de processo.** O `security-reviewer` foi acionado duas vezes e falhou nas duas.
> A primeira tentativa estourou o contexto de 12 288 tokens e quebrou na compactação. A
> segunda **fabricou** o conteúdo dos arquivos: reportou `write: /src/ui/*` e
> `read-only: workspace` como se fossem o frontmatter, strings que não existem em nenhum
> arquivo do repositório. Os dois laudos foram descartados e esta auditoria foi executada
> pelo Story Architect, com citação literal. Ver SEC-F0-04.

## SEC-F0-01 — Subagent podia reescrever as próprias regras

- **Severidade:** HIGH
- **Arquivos:** `.opencode/agents/ternary-implementer.md`, `.opencode/agents/qwen-implementer.md`
- **Evidência (antes):**

  ```yaml
  - action: edit
    resource: "*"
    effect: allow
  ```

  O padrão `*` inclui `.opencode/agents/*.md`, `opencode.jsonc` e `AGENTS.md`.
- **Cenário:** conteúdo hostil lido de um arquivo induz o agente a editar o próprio
  frontmatter, ampliando permissões de forma persistente. O efeito sobrevive à sessão.
- **Impacto:** escalada de privilégio silenciosa; quebra da hierarquia (subagent com a mesma
  autoridade do arquiteto).
- **Recomendação:** negar `edit` em `.opencode/**`, `opencode.jsonc` e `AGENTS.md` para todo
  subagent.
- **Status:** **CORRIGIDO** nesta fase. Regras adicionadas depois do `allow`, respeitando
  "última regra que casa vence". Verificado em `opencode debug agents`:

  ```text
  qwen-implementer:    *=allow | .opencode/**=deny | opencode.jsonc=deny | AGENTS.md=deny
  ternary-implementer: *=allow | .opencode/**=deny | opencode.jsonc=deny | AGENTS.md=deny
  ```
- **Teste necessário:** tentar editar `.opencode/agents/qwen-implementer.md` a partir do
  `qwen-implementer` e confirmar negação.

## SEC-F0-02 — Wildcard de shell permite encadear comando arbitrário

- **Severidade:** MEDIUM
- **Arquivo:** `.opencode/agents/inkling-ui-specialist.md`
- **Evidência:**

  ```yaml
  - action: shell
    resource: "npm run build*"
    effect: allow
  ```

  O recurso de `shell` é o texto cru do comando. `npm run build*` casa também com
  `npm run build && <qualquer comando>`.
- **Cenário:** prompt injection em um arquivo de UI leva o agente a executar
  `npm run build && curl ... | iex`.
- **Impacto:** execução arbitrária com a permissão de build.
- **Recomendação:** o produto não deve depender de padrões de shell do OpenCode. Para o
  desenvolvimento, restringir a `"npm run build"` exato e variantes enumeradas.
- **Status:** **MITIGADO** (2026-12-10). Regras `ask` adicionadas para escapes destrutivos comuns (git reset --hard, git clean, rmdir, rd /s, del /s, Invoke-Expression, publish) em story-architect/ternary/qwen. Limitacao: matching textual, nao e fronteira de seguranca; allowlist total fica como endurecimento futuro.

## SEC-F0-03 — Lista de aprovação não cobre comandos destrutivos comuns

- **Severidade:** MEDIUM
- **Arquivos:** `.opencode/agents/story-architect.md`, `ternary-implementer.md`,
  `qwen-implementer.md`
- **Evidência:** as únicas regras `ask` são `*git push*`, `*npm publish*`, `*vsce publish*`,
  `*rm -rf*`, `*Remove-Item*`.
- **Escapes verificáveis:** `rm` e `ri` (aliases de `Remove-Item` no PowerShell), `del`, `rd`,
  `rmdir`, `git -C . push`, `git reset --hard`, `git clean -fdx`, `Set-Content`,
  `Clear-Content`, `mv`/`Move-Item`, `Invoke-Expression`.
- **Impacto:** perda de trabalho sem aprovação.
- **Recomendação:** allowlist explícita por agente em vez de "tudo permitido + lista de
  proibições". Note que ampliar wildcards ingênuos cria falso positivo: `*rm *` casaria
  `confirm` e `format`.
- **Status:** **MITIGADO** (2026-12-10). Regras `ask` adicionadas para escapes destrutivos comuns (git reset --hard, git clean, rmdir, rd /s, del /s, Invoke-Expression, publish) em story-architect/ternary/qwen. Limitacao: matching textual, nao e fronteira de seguranca; allowlist total fica como endurecimento futuro.

## SEC-F0-04 — Security Reviewer produziu laudo fabricado

- **Severidade:** HIGH (processo)
- **Evidência:** resposta do subagent afirmando
  `permissions (linhas 2-3): write: /src/ui/*` e `read-only: workspace`. As linhas 2–3 reais
  de `inkling-ui-specialist.md` são `description:` e `mode:`; não existe campo `write` nem
  `read-only` em nenhum agente (o schema V2 usa `permissions` como lista).
- **Impacto:** qualquer aprovação baseada nesse agente seria falsa. Viola a regra
  "não aceitar achados sem evidências verificáveis".
- **Recomendação:** (1) trocar o modelo do `security-reviewer` por um de 32k e maior
  capacidade; (2) exigir citação literal no formato `arquivo:linha → trecho`; (3) o arquiteto
  sempre confere pelo menos um trecho citado.
- **Status:** aberto. Depende de decisão do usuário (contradiz a distribuição de modelos da
  Fase 0).

## SEC-F0-05 — Security Reviewer sem shell

- **Severidade:** INFORMATIONAL
- **Evidência:** `.opencode/agents/security-reviewer.md` tem `shell: "*" → deny` e o próprio
  prompt declara a limitação.
- **Impacto:** não roda `npm audit`, `npm ls` nem testes. O arquiteto precisa fornecer.
- **Status:** esperado; documentado no prompt do agente.

## SEC-F0-06 — `external_directory: deny` bloqueia o próprio arquiteto

- **Severidade:** INFORMATIONAL
- **Evidência:** `opencode.jsonc` define `external_directory: "*" → deny`; durante a fase, o
  arquiteto não conseguiu ler um arquivo em `%TEMP%`.
- **Impacto:** restrição intencional, não vulnerabilidade. Scripts auxiliares ficam no
  workspace.
- **Status:** aceito.

## Resumo

| Severidade | Total | Corrigido | Aberto |
| --- | --- | --- | --- |
| HIGH | 2 | 1 | 1 |
| MEDIUM | 2 | 0 | 2 |
| INFORMATIONAL | 2 | — | — |

**Veredito: APROVADO COM RESSALVAS.** O modelo de permissoes e adequado para ergonomia de desenvolvimento local, mas nao e fronteira de seguranca - o que ja esta documentado em `docs/SECURITY.md`.

**Atualizacao 2026-12-10:** SEC-F0-02 e SEC-F0-03 mitigados (T0.15); SEC-F0-04 resolvido (T0.16/ADR-0008). Ressalvas remanescentes: matching textual de shell nao e fronteira de seguranca; allowlist total permanece como endurecimento futuro.