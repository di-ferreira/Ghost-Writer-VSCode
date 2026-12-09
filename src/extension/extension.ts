import * as vscode from 'vscode';

import { createContainer } from './container';
import { guardError } from './errors/errorHandler';
import { PlaceholderViewProvider } from './views/placeholderViewProvider';

const VIEWS: readonly { readonly id: string; readonly title: string }[] = [
  { id: 'storyWriter.writer', title: 'Writer' },
  { id: 'storyWriter.agents', title: 'Agents' },
  { id: 'storyWriter.models', title: 'Models' },
  { id: 'storyWriter.context', title: 'Literary Context' },
];

/**
 * Ativa a extensão Story Writer.
 *
 * Cria o container de composição (canal de saída, logger e tratador de
 * erro) e registra as quatro views da Activity Bar (Writer, Agents, Models
 * e Literary Context). Cada view ainda exibe apenas um placeholder; a
 * interface real chega na etapa T1.06, junto com o host React.
 *
 * O registro inteiro é envolvido em `guardError`: falhas de ativação são
 * tratadas centralmente pelo `ErrorHandler` (log + notificação), sem
 * exceções propagadas para o VS Code.
 */
export function activate(context: vscode.ExtensionContext): void {
  const container = createContainer(context);

  guardError(container.errors, 'Falha ao ativar o Story Writer', () => {
    for (const { id, title } of VIEWS) {
      const disposable = vscode.window.registerWebviewViewProvider(
        id,
        new PlaceholderViewProvider(title),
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
