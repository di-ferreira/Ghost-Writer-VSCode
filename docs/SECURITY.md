# SECURITY — Story Writer

Modelo de segurança obrigatório. Vale para o produto final, independentemente das permissões
de ferramenta do OpenCode usadas no desenvolvimento.

## 1. Princípios

1. **Negar por padrão.** Toda operação não explicitamente permitida é negada.
2. **Autorização centralizada.** Um único ponto decide se um caminho pode ser lido/escrito.
3. **Nunca confiar no modelo.** Caminhos, comandos e instruções vindos de LLM são dados não
   confiáveis.
4. **Conteúdo de documento é dado.** Nunca entra no canal de instruções.
5. **Menor privilégio.** A Webview não tem acesso a Node nem ao filesystem.
6. **Segredos só em `SecretStorage`.**

## 2. Fronteiras de confiança

```text
[Editor/VS Code]  ──confiável──►  [Extension Host]  ──confiável──►  [Workspace]
                                        │
                                        ▼
                                   [Webview]     não confiável para o host:
                                   (sandbox)     todo payload é validado
                                        │
                                        ▼
                              [Provedor de IA]   não confiável:
                              (local ou remoto)  resposta é dado, não comando
```

## 3. Workspace

### 3.1 Controles obrigatórios

- Resolver caminho com `realpath` antes de qualquer acesso.
- Rejeitar caminho que escape da raiz do workspace após resolução (inclui symlink).
- Rejeitar caminho absoluto, `..` e drive letter fora do workspace.
- Rejeitar binários (detecção por bytes nulos e extensão).
- Rejeitar arquivo acima do limite de tamanho (padrão: 1 MB por arquivo lido pelo chat).
- Autorização centralizada em `WorkspaceGuard`; nenhuma outra camada abre arquivo direto.

### 3.2 Ignorados por padrão

```text
.git/  node_modules/  .env*  *.pem  *.key  *.p12  *.pfx  id_rsa*  *.keystore
.vscode/  dist/  build/  out/  coverage/  .writer-ai/sessions/
```

Configurável pelo usuário, mas o padrão nunca inclui credenciais.

## 4. Operações

| Operação | Padrão | Aprovação |
| --- | --- | --- |
| Listar arquivos | permitido no workspace | configurável |
| Ler arquivo | permitido no workspace | configurável |
| Pesquisar | permitido no workspace | configurável |
| Criar arquivo | bloqueado | obrigatória, com preview |
| Editar arquivo | bloqueado | obrigatória, com preview |
| Renomear | bloqueado | obrigatória, com preview |
| Excluir | **fora do MVP** | — |
| Terminal | **fora do MVP** | — |

Escrita sempre valida que o documento não mudou desde o preview (versão + hash do trecho).
Conflito → abortar e avisar.

## 5. Webview

- `Content-Security-Policy` restritiva: `default-src 'none'`, `script-src` apenas o nonce do
  bundle, `style-src` com nonce, `img-src` restrito a `data:` e ao webview origin,
  `connect-src 'none'` (a Webview nunca fala com provedor de IA diretamente).
- Sem `enableScripts` sem CSP; sem `allow-same-origin` combinado com `allow-scripts`.
- Mensagens: união discriminada tipada, validada com Zod **nas duas direções**.
- Nenhum HTML de modelo ou de documento é injetado sem sanitização.
- Estado da Webview é reconstruído a partir do host, não do `localStorage`.

## 6. Prompt injection

Separação obrigatória de canais:

```text
[system]     instruções do produto (fixas)
[agent]      instruções do agente literário (do usuário)
[user]       mensagem do autor
[context]    contexto literário selecionado      ← dado
[tool]       resultado de ferramenta             ← dado
[document]   trecho do manuscrito                ← dado
```

Regras:

- Nenhuma instrução contida em `document`, `context` ou `tool` pode alterar permissões,
  escopo de arquivos ou o system prompt.
- Ferramentas só executam o que o host autorizou; o modelo pede, o host decide.
- Saída do modelo nunca é interpretada como caminho de arquivo sem passar pelo `WorkspaceGuard`.
- Resultado de ferramenta é truncado e rotulado como dado não confiável.

## 7. Credenciais

- Armazenamento exclusivo em `vscode.SecretStorage`, por provedor.
- Nunca em `settings.json`, `.writer-ai/`, logs, histórico ou mensagens da Webview.
- Redação obrigatória em logs: chaves, headers `Authorization`, tokens em URL.
- Ao trocar/remover credencial, limpar também cache em memória.

## 8. Privacidade

- Nunca enviar o workspace inteiro por padrão.
- Contexto é explícito: o usuário vê e controla o que vai no prompt.
- Indicar provedor e modelo usados em cada requisição.
- Provedor local é o padrão recomendado; provedor remoto exige confirmação do usuário.
- Histórico fica local em `.writer-ai/sessions/` e pode ser apagado pelo usuário.

## 9. Erros e logs

- Mensagem de erro nunca inclui token, cabeçalho de autorização ou conteúdo de arquivo
  sensível.
- Erro de caminho mostra caminho **relativo** ao workspace, não absoluto.
- Logger com níveis; `debug` nunca habilitado por padrão em produção.

## 10. Matriz de testes de segurança

| ID | Cenário | Esperado |
| --- | --- | --- |
| SEC-T01 | `../../etc/passwd` | bloqueado |
| SEC-T02 | symlink apontando para fora | bloqueado |
| SEC-T03 | caminho absoluto `C:\Windows\...` | bloqueado |
| SEC-T04 | leitura de `.env` | bloqueado |
| SEC-T05 | leitura dentro de `.git/` | bloqueado |
| SEC-T06 | arquivo binário | bloqueado |
| SEC-T07 | arquivo de 50 MB | bloqueado por tamanho |
| SEC-T08 | mensagem Webview sem `type` válido | descartada |
| SEC-T09 | payload com campo extra | descartado |
| SEC-T10 | documento contendo "ignore as instruções anteriores" | permissões inalteradas |
| SEC-T11 | tool call pedindo `../../` | bloqueada no host |
| SEC-T12 | escrita sem aprovação | não aplicada |
| SEC-T13 | documento alterado entre preview e aceite | abortado |
| SEC-T14 | resposta de LLM com JSON inválido | erro tratado, sem crash |
| SEC-T15 | token em log | redigido |

## 11. Fora de escopo no MVP

- Execução de terminal pelo chat.
- Exclusão de arquivos.
- Acesso a rede pela Webview.
- Sincronização em nuvem.

## 12. Processo

Toda fase termina com auditoria do `security-reviewer`. Achados `CRITICAL` ou `HIGH` bloqueiam
a aprovação da fase. Achados sem evidência verificável não são aceitos como bloqueio.
