# ADR-0005 — Webview React com CSP estrita e sem acesso a Node

- Status: aceito
- Data: 2026-12-08

## Contexto

A Webview é a maior superfície de ataque da extensão: recebe conteúdo gerado por IA e conteúdo
de documentos, e pode ser induzida a executar script se o isolamento for frouxo.

## Decisão

1. React + Zustand na Webview, bundle único por view com Vite.
2. `webview.asWebviewUri` + nonce por renderização; nenhum script inline sem nonce.
3. CSP: `default-src 'none'; img-src ${cspSource} data:; style-src ${cspSource} 'nonce-…';
   script-src 'nonce-…'; connect-src 'none'`.
4. `localResourceRoots` limitado a `media/` e `dist/webview/`.
5. Sem `allow-same-origin` junto de `allow-scripts`.
6. Toda mensagem é união discriminada por `type`, validada com Zod nos dois sentidos.
7. A Webview **nunca** chama provedor de IA nem acessa filesystem; tudo passa pelo extension host.
8. Nenhuma lógica de negócio na Webview: ela recebe estado pronto e emite intenções.

## Consequências

- Streaming chega por mensagens `stream.delta`; a UI só acumula e renderiza.
- Markdown de modelo é sanitizado antes de renderizar; HTML cru é proibido.
- Testes de segurança validam payloads inválidos (SEC-T08, SEC-T09).
