import * as vscode from 'vscode';
import { readFileSync } from 'node:fs';

import type { Logger } from '../../application/ports/logger';
import { redactSensitiveText } from '../../application/logging/redact';
import { parseWebviewMessage } from '../../application/messages/webviewMessages';
import type { HostMessage, ViewId } from '../../application/messages/webviewMessages';
import { OpenAiCompatibleProvider } from '../../infrastructure/providers/openAiCompatibleProvider';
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
    private readonly viewId: ViewId,
    private readonly logger: Logger,
    private readonly baseUrl: string,
  ) {}

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    try {
      this.render(webviewView);
      this.bindMessages(webviewView);
    } catch (error) {
      this.logger.error('Falha ao carregar a Webview do Story Writer', error);
      webviewView.webview.options = { enableScripts: false, localResourceRoots: [] };
      webviewView.webview.html = FALLBACK_HTML;
    }
  }

  private bindMessages(webviewView: vscode.WebviewView): void {
    webviewView.webview.onDidReceiveMessage((raw: unknown) => {
      const result = parseWebviewMessage(raw);
      if (!result.ok) {
        this.logger.warn('Mensagem inválida recebida da Webview', {
          viewId: this.viewId,
          error: result.error,
        });
        return;
      }

      const message = result.value;
      if (message.type === 'ready' || message.type === 'requestState') {
        if (message.type === 'requestState' && message.view !== this.viewId) {
          this.logger.warn('View solicitada não corresponde ao provider', {
            expected: this.viewId,
            received: message.view,
          });
          return;
        }

        const state: HostMessage = {
          type: 'state',
          view: this.viewId,
          schemaVersion: 1,
        };
        void webviewView.webview.postMessage(state);
      } else if (message.type === 'testConnection') {
        void this.testConnection(webviewView);
      }
    });
  }

  /**
   * Testa a conexão com o provedor llama-swap (OpenAI-compatible) usando a
   * `baseUrl` das configurações. Envia o resultado via `connectionResult`,
   * sem expor segredos: a mensagem de erro é a do erro e a lista de modelos
   * contém apenas `id`, `displayName` e `contextLength`.
   */
  private async testConnection(webviewView: vscode.WebviewView): Promise<void> {
    const provider = new OpenAiCompatibleProvider({
      id: 'llama-swap',
      name: 'llama-swap',
      baseUrl: this.baseUrl,
      timeoutMs: 10000,
      fetchFn: undefined,
    });
    try {
      const validation = await provider.validateConnection();
      if (!validation.ok) {
        void webviewView.webview.postMessage({
          type: 'connectionResult',
          ok: false,
          latencyMs: validation.latencyMs,
          message: redactSensitiveText(validation.message),
          models: [],
        });
        return;
      }
      const models = await provider.listModels();
      void webviewView.webview.postMessage({
        type: 'connectionResult',
        ok: true,
        latencyMs: validation.latencyMs,
        message: redactSensitiveText(validation.message),
        models: models.map((model) => ({
          id: model.ref.modelId,
          displayName: model.displayName,
          contextLength: model.contextLength,
        })),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro desconhecido';
      this.logger.error('Falha ao testar conexão do provedor llama-swap', error);
      void webviewView.webview.postMessage({
        type: 'connectionResult',
        ok: false,
        latencyMs: 0,
        message: redactSensitiveText(message),
        models: [],
      });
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
