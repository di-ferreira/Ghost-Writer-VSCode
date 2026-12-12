# Changelog

## 0.0.1 (unreleased)

- Fase 0-2: fundação da extensão, providers (llama-swap/LM Studio/Ollama/OpenAI), contratos webview, segurança base.
- Fase 3: estratégia de autocomplete (FIM/fallback), provider inline com debounce/cancelamento, presets de reescrita, diff/proposta transacional, testes.
- Fase 4: modelo de agente literário, persistência Markdown+frontmatter JSON, schema Zod, CRUD UI local.
- Fase 5: WorkspaceGuard, read/write tools com aprovação/conflito, validação/loop de tool-calls, UI mínima de aprovação, auditoria.
- Fase 6: entidades de contexto literário e context builder com orçamento.
- Fase 7: templates de prompt e sessões com retenção.
- Fase 8: chunking/retriever textual mínimo e interface de vector store.
- Fase 9: estabilização mínima; ver testes/build/integração VS Code.

Ressalvas: várias UIs são mínimas/sem wiring completo host<->webview; loop LLM completo e aprovação real exigem integração adicional.