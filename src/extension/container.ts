import * as vscode from 'vscode';

import type { StoryWriterSettings } from '../application/config/settings';
import type { Logger } from '../application/ports/logger';
import { readSettings } from './config/readSettings';
import type { ErrorHandler } from './errors/errorHandler';
import { VsCodeErrorHandler } from './errors/errorHandler';
import { OutputChannelLogger } from './logging/outputChannelLogger';

/**
 * Container de composição explícito (ADR-0002), sem framework de DI.
 *
 * Este é o ponto de composição: serviços de aplicação e adapters de
 * infraestrutura serão adicionados aqui nas próximas fases.
 */
export interface Container {
  readonly logger: Logger;
  readonly errors: ErrorHandler;
  readonly settings: StoryWriterSettings;
}

export function createContainer(context: vscode.ExtensionContext): Container {
  const channel = vscode.window.createOutputChannel('Story Writer');
  // O OutputChannel é um Disposable: empilhá-lo em `context.subscriptions`
  // garante que o VS Code o descarte ao desativar a extensão.
  context.subscriptions.push(channel);

  const outputLogger = new OutputChannelLogger(channel);
  const errors = new VsCodeErrorHandler(outputLogger);
  const settings = readSettings(outputLogger);
  outputLogger.setMinLevel(settings.logLevel);

  const logger: Logger = outputLogger;
  logger.info('Container inicializado', {
    logLevel: settings.logLevel,
    requestTimeoutMs: settings.requestTimeoutMs,
  });

  return { logger, errors, settings };
}
