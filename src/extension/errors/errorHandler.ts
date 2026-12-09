import * as vscode from 'vscode';

import { isAbortError, toError } from '../../application/logging/errors';
import { redactSensitiveText } from '../../application/logging/redact';
import type { Logger } from '../../application/ports/logger';

/**
 * Porta de tratamento de erros da aplicação.
 *
 * Implementações podem logar, exibir ao usuário ou agir de outra forma.
 * Erros de abort/cancelamento são tratados de forma diferente (sem UI).
 */
export interface ErrorHandler {
  handle(error: unknown, contextMessage: string): void;
}

/**
 * Tratador de erros baseado no VS Code.
 *
 * - Erros de abort/cancelamento (`AbortError`, `CanceledError`) são
 *   apenas registrados em `debug` — o usuário não vê aviso.
 * - Demais erros são registrados em `error` e exibidos via
 *   `window.showErrorMessage`.
 */
export class VsCodeErrorHandler implements ErrorHandler {
  private readonly logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  handle(error: unknown, contextMessage: string): void {
    const safeContext = redactSensitiveText(contextMessage);
    if (isAbortError(error)) {
      this.logger.debug(safeContext, error);
      return;
    }

    this.logger.error(safeContext, error);
    const safeMessage = redactSensitiveText(toError(error).message);
    void vscode.window.showErrorMessage(`${safeContext}: ${safeMessage}`);
  }
}

/**
 * Executa `fn` delegando qualquer erro ao `handler`.
 *
 * Nunca engole silêncio: todo erro é tratado pelo handler, que é
 * responsável por logar e/ou notificar o usuário.
 */
export function guardError(handler: ErrorHandler, contextMessage: string, fn: () => unknown): void {
  try {
    fn();
  } catch (error) {
    handler.handle(error, contextMessage);
  }
}
