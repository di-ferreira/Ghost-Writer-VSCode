# ADR-0003 — Capacidades declaradas por modelo, não por provedor

- Status: aceito
- Data: 2026-12-08

## Contexto

O mesmo endpoint llama-swap serve modelos com e sem visão, com e sem mmproj, com contextos
diferentes (32 768 e 12 288) e com suporte variável a FIM. Presumir capacidade por provedor
produziria falhas silenciosas.

## Decisão

`ProviderCapabilities` é resolvido **por modelo**:

```ts
interface AIProvider {
  capabilities(modelId: string): ProviderCapabilities;
}
```

Campos: `chat`, `streaming`, `tools`, `fim` (`'suffix' | 'native' | null`),
`structuredJson` (`'native' | 'prompted' | null`), `vision`, `embeddings`.

Regras:

1. Capacidade desconhecida = `false`/`null`. Nunca otimista.
2. `infill()` e `embed()` são métodos opcionais, presentes apenas quando a capacidade existe.
3. A UI mostra a capacidade real e a origem da informação (descoberta, config, teste).
4. Capacidade é sobrescrevível pelo usuário em configuração, com aviso de que é declaração
   manual não verificada.

## Consequências

- Autocomplete escolhe FIM só quando disponível; senão usa estratégia de continuação via chat.
- Modelos sem visão nunca recebem imagem.
- Teste de conexão reporta capacidades efetivamente observadas.
