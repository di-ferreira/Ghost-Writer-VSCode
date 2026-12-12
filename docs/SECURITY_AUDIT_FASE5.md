# Auditoria de acesso a arquivos — Fase 5 (T5.07)

Data: 2026-12-12. Auditor: Story Architect (manual, baseado em código/testes).

## Escopo
- `src/application/security/workspaceGuard.ts`
- `src/application/workspace/readTools.ts`
- `src/application/workspace/writeTools.ts`
- `src/application/workspace/toolCalling.ts`
- `src/webview/views/WriterView.tsx` (aprovação mínima)

## Evidências
- Testes: `tests/unit/security/workspaceGuard.test.ts`, `tests/unit/workspace/readTools.test.ts`, `tests/unit/workspace/writeTools.test.ts`, `tests/unit/workspace/toolCalling.test.ts`, `tests/unit/security/secMatrix.test.ts`.
- Integração VS Code: `npm run test:integration` — 4 passing, exit 0.

## Controles confirmados
- **Path traversal/nulo**: `WorkspaceGuard.resolvePath` rejeita `..`, fora da raiz e byte nulo.
- **Symlink escape**: realpath do alvo/pai comparado ao realpath da raiz; escape rejeitado (teste pula se SO não suporta symlink).
- **Tamanho/binário**: limite de bytes e rejeição de buffer com NUL.
- **Leitura**: read tools usam guard; walk pula symlinks.
- **Escrita**: aprovação explícita obrigatória; conflito por hash/existência; paths validados pelo guard.
- **Tool calls**: allowlist + schema Zod + parse JSON seguro; chamadas inválidas/não permitidas não executam.

## Lacunas
- **MÉDIO**: `get_active_file/get_selection/get_project_context` não implementados.
- **MÉDIO**: loop LLM+tool-calling e aprovação real host/UI não ligados (núcleo pronto).
- **BAIXO**: `listFiles` não faz realpath por entrada individual (risco residual baixo; symlinks pulados).
- **INFO**: UI de aprovação é placeholder local.

## Veredito
**Aprovado para núcleo da Fase 5 (com ressalvas).** Não expor escrita ao LLM sem wiring de aprovação.