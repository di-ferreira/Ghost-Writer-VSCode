# PRODUCT_SPEC — Story Writer

## 1. Visão

Transformar o VS Code em ambiente de escrita literária assistida por IA, mantendo o autor no
controle total do texto e da voz autoral.

## 2. Público

Autores de romances, contos, novelas, roteiros, HQs, mangás, webtoons e universos ficcionais.
Foco **exclusivo** em ficção. Não priorizar texto acadêmico, técnico, marketing ou corporativo.

## 3. Formatos

MVP: `.md`, `.txt`, `.rst`, `.tex`. Arquitetura preparada para novos formatos via registro de
`DocumentFormat` (extensão → parser de estrutura → capacidades).

## 4. Princípios de produto

1. O autor controla toda alteração; nada é aplicado sem confirmação.
2. A IA preserva a voz autoral.
3. Contexto narrativo informa as sugestões.
4. O usuário controla o que é enviado ao provedor.
5. Nenhum provedor é obrigatório.
6. Agentes e prompts são personalizáveis.
7. O projeto é versionável com Git (texto puro).
8. Recursos avançados não complicam a interface.
9. Funciona com provedores locais e remotos.
10. Arquitetura evolutiva.

## 5. Funcionalidades

### 5.1 Autocomplete literário

- `InlineCompletionItemProvider`.
- Modo automático e manual.
- Debounce configurável; cancelamento da requisição anterior.
- Contexto anterior e posterior ao cursor.
- Contexto literário: personagens, diálogos, ambientes, tempo verbal, ponto de vista, estilo,
  idioma, continuidade.
- Provedor e modelo configuráveis por tarefa.
- FIM quando suportado; fallback explícito quando não.
- Critério de aceitação: sugestão aparece em < 3 s com modelo quente; nunca substitui texto
  sem aceite; cancelar não deixa estado pendente.

### 5.2 Reescrita

Presets: melhorar escrita, tornar mais literário, aumentar descrição, aumentar emoção,
show-don't-tell, melhorar diálogos, melhorar ritmo, reduzir repetições, alterar perspectiva,
ajustar tempo verbal, preservar estilo autoral, reescrita personalizada.

Apresenta original, sugerido, diff, e ações aceitar/rejeitar/regenerar/copiar/inserir abaixo.

Critério: texto original preservado até o aceite; documento alterado entre preview e aceite
aborta a operação.

### 5.3 Agentes literários

Sistema **independente** dos subagents de desenvolvimento. O usuário cria, edita, exclui,
ativa, desativa e configura: instruções, provedor, modelo, ferramentas, contexto.

- Persistência global e por projeto.
- Projeto: `.writer-ai/agents/<slug>.md` com frontmatter YAML.
- Critério: CRUD funciona, arquivos válidos, config validada com Zod.

### 5.4 Chat contextual

Painel de chat com ferramentas internas de workspace. Leitura e escrita separadas; escrita
exige aprovação com preview. Referências reais (arquivo + linha). Sem terminal no MVP.

Critério: chat consulta apenas arquivos autorizados; toda escrita passa por aprovação;
acesso externo ao workspace é bloqueado.

### 5.5 Contexto literário

`.writer-ai/context/` com obra, sinopse, premissa, tema, gênero, guia de estilo, personagens,
lugares, glossário, linha do tempo, worldbuilding, resumos de capítulo, conflitos,
relacionamentos, revelações e pendências narrativas.

O usuário escolhe o que entra no contexto de cada requisição.

### 5.6 RAG

MVP: busca textual, indexação incremental simples, seleção de arquivos, resumos, recuperação
por relevância. Evolução: embeddings locais, vector store, chunking, re-ranking, busca
semântica. Banco vetorial **não** é obrigatório no MVP.

### 5.7 Biblioteca de prompts

Prompts reutilizáveis por categoria, com variáveis, edição e compartilhamento por projeto.
Categorias: personagens, diálogos, cenas, conflitos, ambientação, sinopses, revisão,
continuidade, desenvolvimento narrativo.

### 5.8 Histórico

Por projeto: conversas, agente, modelo, provedor, arquivos consultados, operações, datas,
resultados. Recuperar, continuar e excluir sessões. Nunca registrar credenciais.

## 6. Interface

Activity Bar dedicada com:

- **Writer/Chat** — conversas, entrada, agente ativo, modelo ativo, contexto usado, referências.
- **Agents** — lista, criar, editar, excluir, permissões, instruções.
- **Models** — provedores, modelos, teste de conexão, modelo por tarefa, configurações.
- **Literary Context** — obra, personagens, lugares, guia de estilo, glossário, linha do tempo,
  resumos, worldbuilding.

Seções adicionais: biblioteca de prompts e histórico.

Diretrizes: identidade visual do VS Code, temas claro/escuro, minimalista, acessível,
responsiva, com estados de vazio/carregando/erro/sucesso.

## 7. Requisitos não funcionais

| Requisito | Meta |
| --- | --- |
| Ativação da extensão | < 500 ms sem rede |
| Bundle da Webview | < 500 KB gzip no MVP |
| Autocomplete (modelo quente) | primeira sugestão < 3 s |
| Isolamento | nenhuma leitura fora do workspace |
| Tipagem | `strict` sem `any` injustificado |
| Cobertura de testes | domínio e use cases ≥ 80 % |
| Privacidade | contexto explícito, nada enviado por padrão além do necessário |

## 8. Fora de escopo (MVP)

- Editor de texto próprio.
- Execução de terminal pelo chat.
- Exclusão de arquivos.
- Colaboração em tempo real.
- Sincronização em nuvem.
- Geração de imagens ou capas.
- Tradução automática de obras completas.

## 9. Critérios de sucesso

1. Autor consegue escrever um capítulo inteiro com autocomplete e reescrita sem sair do VS Code.
2. Nenhuma alteração de texto acontece sem ação explícita do autor.
3. Funciona 100 % offline com llama-swap, LM Studio ou Ollama.
4. Projeto versionável: todo estado relevante em texto no `.writer-ai/`.
5. Nenhuma vulnerabilidade `CRITICAL` ou `HIGH` conhecida no empacotamento.
