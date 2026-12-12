import * as vscode from 'vscode';

import type { ViewId } from '../application/messages/webviewMessages';
import { createContainer } from './container';
import { guardError } from './errors/errorHandler';
import { StoryInlineCompletionProvider } from './completion/storyInlineCompletionProvider';
import { StoryWriterViewProvider } from './views/storyWriterViewProvider';

const VIEWS: readonly { readonly id: string; readonly viewId: ViewId; readonly title: string }[] = [
  { id: 'storyWriter.writer', viewId: 'writer', title: 'Writer' },
  { id: 'storyWriter.agents', viewId: 'agents', title: 'Agents' },
  { id: 'storyWriter.models', viewId: 'models', title: 'Models' },
  { id: 'storyWriter.context', viewId: 'context', title: 'Literary Context' },
];

/**
 * Ativa a extensão Story Writer.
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
          context.globalStorageUri.fsPath,
        ),
        { webviewOptions: { retainContextWhenHidden: false } },
      );
      context.subscriptions.push(disposable);
    }

    const completionProvider = vscode.languages.registerInlineCompletionItemProvider(
      [
        { language: 'markdown' },
        { language: 'plaintext' },
      ],
      new StoryInlineCompletionProvider({
        logger: container.logger,
        baseUrl: container.settings.llamaSwapBaseUrl,
        timeoutMs: container.settings.requestTimeoutMs,
      }),
    );
    context.subscriptions.push(completionProvider);

    container.logger.info('Story Writer ativado');
  });
}

/**
 * Desativa a extensão Story Writer.
 */
export function deactivate(): void {
  // Nada a fazer: os disposables da ativação são liberados pelo VS Code.
}
