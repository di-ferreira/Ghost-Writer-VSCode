import { describe, expect, it } from 'vitest';

import { buildWebviewHtml, createNonce, extractAssetPaths } from '../../src/extension/views/webviewHtml';

/**
 * Fixatura correspondente ao index.html gerado pelo Vite
 * (`npm run build` → `dist/webview/index.html`).
 */
const VITE_INDEX_HTML = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Story Writer</title>
    <script type="module" crossorigin src="./assets/index-DUs_WpcW.js"></script>
    <link rel="stylesheet" crossorigin href="./assets/index-D4j0eswR.css">
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
`;

describe('extractAssetPaths', () => {
  it('extrai script e style do index.html gerado pelo Vite', () => {
    const result = extractAssetPaths(VITE_INDEX_HTML);

    expect(result.script).toBe('./assets/index-DUs_WpcW.js');
    expect(result.style).toBe('./assets/index-D4j0eswR.css');
  });

  it('aceita caminhos absolutos (/assets/...)', () => {
    const html = `<html><head>
      <script type="module" crossorigin src="/assets/index-abc123.js"></script>
      <link rel="stylesheet" crossorigin href="/assets/index-def456.css">
    </head></html>`;

    expect(extractAssetPaths(html)).toEqual({
      script: '/assets/index-abc123.js',
      style: '/assets/index-def456.css',
    });
  });

  it('lança erro quando o script não existe', () => {
    const html = `<html><head>
      <link rel="stylesheet" href="./assets/index-D4j0eswR.css">
    </head></html>`;

    expect(() => extractAssetPaths(html)).toThrow(Error);
  });

  it('lança erro quando o style não existe', () => {
    const html = `<html><head>
      <script type="module" src="./assets/index-DUs_WpcW.js"></script>
    </head></html>`;

    expect(() => extractAssetPaths(html)).toThrow(Error);
  });
});

describe('createNonce', () => {
  it('retorna string com pelo menos 16 caracteres', () => {
    expect(createNonce().length).toBeGreaterThanOrEqual(16);
  });

  it('usa apenas caracteres seguros para HTML e CSP', () => {
    expect(createNonce()).toMatch(/^[A-Za-z0-9+/=_-]+$/);
  });

  it('gera valores diferentes a cada chamada', () => {
    expect(createNonce()).not.toEqual(createNonce());
  });
});

describe('buildWebviewHtml', () => {
  const options = {
    viewId: 'writer',
    cspSource: 'vscode-resource:',
    nonce: 'abc123nonce',
    assets: {
      scriptUri: 'vscode-resource:extension/storyWriter/dist/webview/assets/index-DUs_WpcW.js',
      styleUri: 'vscode-resource:extension/storyWriter/dist/webview/assets/index-D4j0eswR.css',
    },
  };

  it('contém o CSP estrito com nonce e connect-src none', () => {
    const html = buildWebviewHtml(options);

    expect(html).toContain(
      "default-src 'none'; img-src vscode-resource: data:; style-src vscode-resource: 'nonce-abc123nonce'; script-src 'nonce-abc123nonce'; font-src vscode-resource: data:; connect-src 'none';",
    );
  });

  it('contém meta charset e viewport', () => {
    const html = buildWebviewHtml(options);

    expect(html).toContain('<meta charset="UTF-8" />');
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1.0" />');
  });

  it('contém data-view com o viewId da view', () => {
    const html = buildWebviewHtml(options);

    expect(html).toContain('<div id="root" data-view="writer"></div>');
  });

  it('referencia os URIs de script e style com nonce', () => {
    const html = buildWebviewHtml(options);

    expect(html).toContain(
      '<script type="module" nonce="abc123nonce" src="vscode-resource:extension/storyWriter/dist/webview/assets/index-DUs_WpcW.js"></script>',
    );
    expect(html).toContain(
      '<link rel="stylesheet" nonce="abc123nonce" href="vscode-resource:extension/storyWriter/dist/webview/assets/index-D4j0eswR.css" />',
    );
  });

  it('não contém unsafe-inline, unsafe-eval nem origens https amplas', () => {
    const html = buildWebviewHtml(options);

    expect(html).not.toContain('unsafe-inline');
    expect(html).not.toContain('unsafe-eval');
    expect(html).not.toContain('img-src vscode-resource: https:');
    expect(html).not.toContain('font-src vscode-resource: https:');
  });
});
