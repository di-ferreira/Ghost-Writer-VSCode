import * as vscode from 'vscode';
import { readFileSync } from 'node:fs';

import type { Logger } from '../../application/ports/logger';
import { buildWebviewHtml, createNonce, extractAssetPaths } from './webviewHtml';

/**
 * HTML de fallback exibido quando o build da Webview não está disponível.
 *
 * A CSP é estrita (`default-src 'none'`) e o texto não inclui detalhes
 * internos (stack trace, caminhos ou mensagem de erro do Node).
 */
const FALLBACK_HTML = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none';" />
</head>
<body>
  <p>Não foi possível carregar a interface do Story Writer. Execute o build da Webview.</p>
</body>
</html>
`;

/**
 * Provedor da Webview do Story Writer (T1.03b).
 *
 * Carrega o bundle React compilado por Vite (em `dist/webview/`) e monta um
 * HTML com CSP estrita e nonce por renderização. O `viewId` é o sufixo curto
 * da view (`writer`, `agents`, `models`, `context`), usado pelo React para
 * identificar qual seção renderizar em `data-view`.
 */
export class StoryWriterViewProvider implements vscode.WebviewViewProvider {
  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly viewId: string,
    private readonly logger: Logger,
  ) {}

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    try {
      this.render(webviewView);
    } catch (error) {
      this.logger.error('Falha ao carregar a Webview do Story Writer', error);
      webviewView.webview.options = { enableScripts: false, localResourceRoots: [] };
      webviewView.webview.html = FALLBACK_HTML;
    }
  }

  private render(webviewView: vscode.WebviewView): void {
    const webview = webviewView.webview;
    webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview')],
    };

    const indexHtml = readFileSync(
      vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview', 'index.html').fsPath,
      'utf8',
    );
    const { script, style } = extractAssetPaths(indexHtml);

    webview.html = buildWebviewHtml({
      viewId: this.viewId,
      cspSource: webview.cspSource,
      nonce: createNonce(),
      assets: {
        scriptUri: webview
          .asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview', script))
          .toString(),
        styleUri: webview
          .asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview', style))
          .toString(),
      },
    });
  }
}
