# ADR-0006 — RAG faseado: texto primeiro, embeddings depois

- Status: aceito
- Data: 2026-12-08

## Contexto

Embeddings locais exigem modelo adicional na GPU de 12 GB e aumentam complexidade. O produto
precisa de contexto relevante antes de justificar um vector store.

## Decisão

- **MVP (Fase 8 inicial):** índice textual incremental em memória, reconstruído a partir dos
  arquivos do workspace autorizados. Recuperação por:
  1. correspondência exata de termos,
  2. frequência (BM25 simplificado),
  3. proximidade com o contexto literário selecionado,
  4. recência de edição como desempate.
- **Evolução:** embeddings locais, chunking semântico, vector store em arquivo, re-ranking.
- O índice é **cache derivado**, nunca fonte de verdade: pode ser apagado sem perda.
- Toda recuperação respeita as mesmas permissões de leitura do chat.
- Toda resposta cita arquivo e faixa de linhas das fontes usadas.

## Consequências

- Nenhuma dependência de banco vetorial no MVP.
- Interface `Retriever` estável, com duas implementações previstas (`TextRetriever`,
  `VectorRetriever`).
- Migrar para embeddings não altera `application`, apenas troca a implementação.
