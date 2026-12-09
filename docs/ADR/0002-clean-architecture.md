# ADR-0002 — Clean Architecture em quatro camadas

- Status: aceito
- Data: 2026-12-08

## Contexto

A extensão precisa funcionar com provedores locais e remotos, ser testável sem VS Code e
evoluir para RAG sem reescrever o núcleo. O prompt mestre exige que `domain` não dependa de
VS Code, React ou provedores.

## Decisão

Quatro camadas com dependência apontando para dentro:

```text
presentation (src/extension, src/webview)
  → application (src/application)
    → domain (src/domain)
infrastructure (src/infrastructure) → domain
```

- `domain` contém entidades, value objects, regras e **ports** (interfaces).
- `application` contém use cases e serviços, dependendo apenas de ports.
- `infrastructure` implementa os ports (providers, workspace, persistência, índice).
- `presentation` compõe tudo e traduz eventos de VS Code/React.

Injeção de dependência manual via um `Container` explícito na ativação; sem framework de DI.

## Consequências

- Testes de domínio e use case rodam em Vitest puro, sem VS Code.
- Trocar provedor não toca em `application`.
- Custo: mais arquivos e interfaces. Aceitável por ser a base do produto.
- Proibido: importar `vscode` em `domain`/`application`. Verificado por regra de lint.
