import { randomBytes } from 'node:crypto';

export interface WebviewAssetUris {
  readonly scriptUri: string;
  readonly styleUri: string;
}

export interface WebviewHtmlOptions {
  readonly viewId: string;
  readonly cspSource: string;
  readonly nonce: string;
  readonly assets: WebviewAssetUris;
}

/**
 * Escapa um valor para uso dentro de um atributo HTML.
 *
 * O `viewId` vem do próprio código da extensão (um dos 4 ids conhecidos),
 * mas escapar sequências perigosas mantém a função segura.
 */
function escapeAttributeValue(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Gera o HTML da Webview com CSP estrita e nonce.
 *
 * - `default-src 'none'` como base: nada é permitido por padrão.
 * - Scripts só via nonce; estilos só via `cspSource` + nonce.
 * - Sem script inline, sem event handler inline e sem `unsafe-inline`/`unsafe-eval`.
 */
export function buildWebviewHtml(options: WebviewHtmlOptions): string {
  const { viewId, cspSource, nonce, assets } = options;
  const csp =
    `default-src 'none'; ` +
    `img-src ${cspSource} data:; ` +
    `style-src ${cspSource} 'nonce-${nonce}'; ` +
    `script-src 'nonce-${nonce}'; ` +
    `font-src ${cspSource} data:; ` +
    `connect-src 'none';`;

  return `<!doctype html><html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="${csp}" />
  <link rel="stylesheet" nonce="${nonce}" href="${assets.styleUri}" />
</head>
<body>
  <div id="root" data-view="${escapeAttributeValue(viewId)}"></div>
  <script type="module" nonce="${nonce}" src="${assets.scriptUri}"></script>
</body>
</html>
`;
}

/**
 * Extrai os caminhos de script e style do index.html gerado pelo Vite.
 *
 * Aceita caminhos relativos como `./assets/foo.js` ou `/assets/foo.js`.
 * Lança Error se não encontrar o script ou o style.
 */
export function extractAssetPaths(indexHtml: string): { readonly script: string; readonly style: string } {
  const scriptMatch = indexHtml.match(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/);
  const styleMatch = indexHtml.match(/<link\b[^>]*\bhref="([^"]+)"[^>]*>/);

  if (scriptMatch === null) {
    throw new Error('Não foi possível extrair o script do index.html da Webview.');
  }
  if (styleMatch === null) {
    throw new Error('Não foi possível extrair o style do index.html da Webview.');
  }

  const script = scriptMatch[1];
  const style = styleMatch[1];
  if (script === undefined || style === undefined) {
    throw new Error('Não foi possível extrair o script ou o style do index.html da Webview.');
  }

  return { script, style };
}

/**
 * Gera nonce criptograficamente aleatório (base64url), com pelo menos 16
 * caracteres.
 *
 * 16 bytes aleatórios = 22 caracteres em base64url (sem padding).
 */
export function createNonce(): string {
  return randomBytes(16).toString('base64url');
}
