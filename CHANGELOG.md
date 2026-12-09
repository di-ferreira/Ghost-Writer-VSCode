# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).
Versionamento semântico.

## [Unreleased]

### Adicionado — Fase 0 (Discovery)

- Documentação de produto, arquitetura, provedores, segurança, plano de implementação e
  protocolo multiagente.
- ADRs 0001–0006.
- Configuração do provider `llama-swap` em `opencode.jsonc` (schema OpenCode V2).
- Cinco agentes de desenvolvimento em `.opencode/agents/` com permissões individuais.
- Validação do endpoint llama-swap: 8 modelos identificados, streaming e tool calling
  testados, visão verificada por modelo.
- Relatório de Discovery com dados medidos (`docs/DISCOVERY.md`) e ferramenta reproduzível
  (`tools/probe-llama-swap.mjs`).
- Auditoria de segurança da Fase 0 (`docs/SECURITY_AUDIT_FASE0.md`).
- Endurecimento: subagents não podem editar `.opencode/**`, `opencode.jsonc` nem `AGENTS.md`.

### Notas

- Nenhum código de produto foi escrito nesta fase.
- O `security-reviewer` falhou duas vezes (estouro de contexto e laudo fabricado); a auditoria
  foi executada pelo Story Architect. Ver SEC-F0-04.
