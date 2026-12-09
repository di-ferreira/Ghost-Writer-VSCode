# MULTI_AGENT — Story Writer

Como o desenvolvimento é conduzido. Fonte de verdade para hierarquia, modelos e delegação.

## 1. Hierarquia

```text
STORY ARCHITECT                       .opencode/agents/story-architect.md
modelo escolhido manualmente          mode: primary
│
├── TERNARY IMPLEMENTER               ternary-bonsai-2.5-27b-pq2_0-mtp-text
├── QWEN IMPLEMENTER                  qwen3.5-9b-uncensored-q8
├── INKLING UI SPECIALIST             inkling-2-mini-ud-q2_k_xl
└── SECURITY REVIEWER                 qwen3.8-27b-iq2xxs-text
```

- `story-architect` não declara `model`: o usuário escolhe no OpenCode.
- Subagents não criam hierarquia própria nem delegam (`subagent: "*" → deny`).
- Somente o Story Architect distribui tarefas e aprova entregas.

## 2. Modelos

Configurados no provider `llama-swap` em `opencode.jsonc`, descobertos em
`GET http://127.0.0.1:8080/v1/models` (ver `docs/PROVIDERS.md`).

| Agente | Referência | Contexto | Visão |
| --- | --- | --- | --- |
| Story Architect | escolhido pelo usuário | — | — |
| Ternary Implementer | `llama-swap/ternary-bonsai-2.5-27b-pq2_0-mtp-text` | 32 768 | **não** |
| Qwen Implementer | `llama-swap/qwen3.5-9b-uncensored-q8` | 12 288 | sim |
| Inkling UI Specialist | `llama-swap/inkling-2-mini-ud-q2_k_xl` | 32 768 | **não** |
| Security Reviewer | `llama-swap/qwen3.8-27b-iq2xxs-text` | 32 768 | não |

Modelos adicionais disponíveis para avaliação (não atribuídos automaticamente):
`gemma-4-26b-a4b-it-ud-q2_k_xl`, `qwen3.5-4b-claude-opus-q4`, `qwen3.8-27b-iq2xxs`,
`qwen3.8-27b-iq2xxs-text`, `ternary-bonsai-2.5-27b-pq2_0-mtp` (variante com visão).

Sufixo `-text` é um identificador distinto: sem mmproj, sem imagem. Não presumir paridade.

### Limitação operacional do `qwen-implementer` (12 288 tokens)

Medido em 2026-12-08: uma tarefa de escopo pequeno (7 arquivos novos, contrato autossuficiente)
**falhou antes de escrever qualquer arquivo** — a compactação de contexto estourou o limite de
saída do modelo. O `qwen3.5-9b` não sobrevive à leitura de documentos longos.

Regras práticas:

- Contrato para o `qwen-implementer` deve ser **autossuficiente** e proibir leitura de `docs/`.
- Tarefa deve caber em ~2 arquivos de saída e ~3 arquivos lidos.
- Qualquer tarefa que exija ler `ARCHITECTURE.md`, `SECURITY.md` ou mais de um ADR vai para o
  `ternary-implementer` (32 768 tokens).
- Se a compactação falhar, **nenhum arquivo é escrito**: verifique o disco antes de reatribuir.

## 3. Permissões

| Agente | read/glob/grep | edit | shell | subagent | webfetch |
| --- | --- | --- | --- | --- | --- |
| story-architect | allow | allow | allow (ask em push/remove) | só os 4 | allow |
| ternary-implementer | allow | allow | allow (deny `git init/remote/commit`; ask em push/publish/remove) | deny | deny |
| qwen-implementer | allow | allow | allow (deny `git init/remote/commit`; ask em push/publish/remove) | deny | deny |
| inkling-ui-specialist | allow | só `src/webview/**`, `media/**` | só build/test/typecheck | deny | deny |
| security-reviewer | allow | deny | deny | deny | deny |

Essas permissões são ergonomia de desenvolvimento. **Não** são a fronteira de segurança do
produto final: a extensão implementa autorização própria (`docs/SECURITY.md`).

Nenhum subagent pode `git init`, `git remote` ou `git commit` (negação explícita). Versionamento
é decisão do usuário; o `ternary-implementer` violou essa regra em 2026-12-08 criando um remote
falso, e a negação foi adicionada depois disso.

## 4. Task Contract

Nenhuma tarefa de implementação é delegada sem este contrato preenchido.

```markdown
# TASK CONTRACT

## Identificação
ID: T-<fase>.<n>
Nome:
Agente responsável:
Fase:

## Objetivo
Resultado esperado em uma ou duas frases.

## Contexto
Módulos, ADRs e documentos relevantes. O que o agente precisa saber.

## Escopo
O que deve ser implementado. Lista fechada.

## Arquivos permitidos
- caminho/arquivo.ts (criar | modificar)

## Arquivos protegidos
- caminho/arquivo.ts — motivo

## Contratos
Interfaces, tipos e regras que não podem ser alterados.

## Critérios de aceitação
- [ ] condição objetiva e verificável
- [ ] ...

## Testes
Testes a criar e comandos a executar.

## Restrições
Decisões que não podem ser alteradas nesta tarefa.

## Dependências
Outras tarefas/módulos necessários (IDs).

## Entrega
Relatório de 10 seções (ver §5).
```

## 5. Relatório de entrega

1. Resumo da implementação
2. Arquivos criados
3. Arquivos modificados
4. Decisões técnicas
5. Testes criados
6. Testes executados (comando + saída real)
7. Resultados
8. Limitações
9. Problemas identificados
10. Pendências de integração

## 6. Seleção de agente

| Tipo de tarefa | Agente |
| --- | --- |
| Arquitetura global, contratos, integração | Story Architect |
| Módulo complexo, domínio, persistência, adapters | Ternary Implementer |
| Integração que cruza módulos | Ternary Implementer |
| Componente/funcionalidade pequena | Qwen Implementer |
| Schema Zod, validação, teste unitário | Qwen Implementer |
| Correção pontual de bug | Qwen Implementer |
| React, CSS, UX, estados visuais | Inkling UI Specialist |
| Auditoria de segurança | Security Reviewer |
| Decisão de integração e aprovação | Story Architect |

## 7. Paralelismo e recursos

Hardware: RTX 3060 12 GB, 32 GB RAM, llama-swap com swap de modelos.

- **Padrão: uma geração local por vez.**
- Paralelismo só entre tarefas sem conflito de arquivos **e** com custo de modelo compatível.
- Combinações seguras: Ternary em módulo backend + Inkling em `src/webview/**`.
- Combinações proibidas: dois agentes no mesmo arquivo; Inkling tocando domínio; dois agentes
  refatorando o mesmo módulo; agentes criando configurações incompatíveis.
- Aumentar concorrência só depois de medir swapping real (latência, falha de memória, timeout).

## 8. Ciclo de revisão

1. Receber relatório.
2. Inspecionar o diff real dos arquivos (não confiar no relatório).
3. Conferir aderência ao contrato e à arquitetura.
4. Revisar os testes criados.
5. Executar typecheck, testes, lint e build por conta própria.
6. Registrar problemas e abrir tarefa de correção se necessário.
7. Aprovar só com evidência. Atualizar `docs/IMPLEMENTATION_PLAN.md`.

## 9. Validação de capacidades de modelo

Antes de atribuir um modelo a uma função, verificar de fato:

- `/v1/models` responde e o ID existe.
- Geração simples funciona.
- Streaming funciona.
- Tool calling funciona (formato de `tool_calls`).
- Visão funciona, se a função depende dela.
- Limite de contexto declarado corresponde ao comportamento real.

Resultado consolidado em `docs/PROVIDERS.md`. Não inferir capacidade pelo nome do modelo.
