# Story Writer

Extensão do Visual Studio Code para escrita literária assistida por IA — autocomplete,
reescrita, agentes literários personalizados, chat com contexto do projeto e contexto
literário estruturado.

> **Status: Fase 1 — Fundação.** A extensão já ativa, registra as views da Activity Bar e
> compila; a interface real e os provedores de IA chegam nas próximas fases.

## Por que existe

O VS Code já é um excelente editor de texto. O Story Writer não tenta substituí-lo: ele
acrescenta o que falta para escrever ficção — memória narrativa, voz autoral, agentes
especializados e sugestões que respeitam continuidade.

## Princípios

- O autor controla toda alteração. Nada é aplicado sem confirmação.
- A voz autoral é preservada.
- Funciona 100 % offline com modelos locais (llama-swap, LM Studio, Ollama).
- Nenhum provedor é obrigatório.
- O projeto é versionável com Git: estado em texto dentro de `.writer-ai/`.
- Segurança e privacidade desde a fundação.

## Desenvolvimento

O desenvolvimento é conduzido por uma equipe multiagente no OpenCode:

| Agente | Papel |
| --- | --- |
| `story-architect` | arquitetura, planejamento, orquestração, revisão |
| `ternary-implementer` | módulos complexos, integrações, persistência |
| `qwen-implementer` | tarefas delimitadas, schemas, testes, correções |
| `inkling-ui-specialist` | React, CSS, UX, estados visuais |
| `security-reviewer` | auditoria somente leitura |

```bash
# no diretório do projeto
opencode            # escolha o agente story-architect e o modelo
opencode debug agents   # confirma a descoberta dos agentes
```

## Documentação

Os documentos de engenharia ficam em `docs/` (não são incluídos no VSIX):

- `docs/PRODUCT_SPEC.md` — requisitos e comportamentos
- `docs/ARCHITECTURE.md` — camadas, módulos e contratos
- `docs/PROVIDERS.md` — provedores e capacidades verificadas
- `docs/SECURITY.md` — modelo de segurança e matriz de testes
- `docs/MULTI_AGENT.md` — hierarquia, modelos e Task Contract
- `docs/IMPLEMENTATION_PLAN.md` — fases, tarefas e status
- `docs/DISCOVERY.md` — relatório da Fase 0 com dados medidos
- `docs/SECURITY_AUDIT_FASE0.md` — auditoria do modelo de permissões
- `docs/TOOLCHAIN.md` — versões fixadas e compatibilidade
- `docs/ADR/` — decisões arquiteturais

## Ambiente validado

- VS Code 1.142.0 · Node 26.2.0 · OpenCode 2.4.2
- llama-swap em `http://127.0.0.1:8080/v1`
- RTX 3060 12 GB · 32 GB RAM

## Licença

Definir antes da Fase 1.
