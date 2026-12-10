import * as vscode from 'vscode';

import type { ViewId } from '../application/messages/webviewMessages';
import { createContainer } from './container';
import { guardError } from './errors/errorHandler';
import { StoryWriterViewProvider } from './views/storyWriterViewProvider';

const VIEWS: readonly { readonly id: string; readonly viewId: ViewId; readonly title: string }[] = [
  { id: 'storyWriter.writer', viewId: 'writer', title: 'Writer' },
  { id: 'storyWriter.agents', viewId: 'agents', title: 'Agents' },
  { id: 'storyWriter.models', viewId: 'models', title: 'Models' },
  { id: 'storyWriter.context', viewId: 'context', title: 'Literary Context' },
];

/**
 * Ativa a extensão Story Writer.
 *
 * Cria o container de composição (canal de saída, logger, tratador de erro
 * e configurações validadas) e registra as quatro views da Activity Bar
 * (Writer, Agents, Models e Literary Context). Cada view carrega o bundle
 * React compilado por Vite (`dist/webview/`) via host com CSP estrita e nonce.
 *
 * O registro inteiro é envolvido em `guardError`: falhas de ativação são
 * tratadas centralmente pelo `ErrorHandler` (log + notificação), sem
 * exceções propagadas para o VS Code.
 */
export function activate(context: vscode.ExtensionContext): void {
  const container = createContainer(context);

  guardError(container.errors, 'Falha ao ativar o Story Writer', () => {
    for (const { id, viewId } of VIEWS) {
      const disposable = vscode.window.registerWebviewViewProvider(
        id,
        new StoryWriterViewProvider(
          context.extensionUri,
          viewId,
          container.logger,
          container.settings.llamaSwapBaseUrl,
        ),
        { webviewOptions: { retainContextWhenHidden: false } },
      );
      context.subscriptions.push(disposable);
    }
    // Dentro do bloco protegido: se o registro falhar, não registramos
    // "ativado" no log.
    container.logger.info('Story Writer ativado');
  });
}

/**
 * Desativa a extensão Story Writer.
 *
 * Os disposables registrados na ativação são descartados automaticamente
 * pelo VS Code.
 */
export function deactivate(): void {
  // Nada a fazer: os disposables da ativação são liberados pelo VS Code.
}
