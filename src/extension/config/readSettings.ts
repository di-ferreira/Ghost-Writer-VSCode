import * as vscode from 'vscode';

import { parseSettings } from '../../application/config/settings';
import type { StoryWriterSettings } from '../../application/config/settings';
import type { Logger } from '../../application/ports/logger';

/**
 * Lê as configurações do VS Code e as valida com fallback para defaults.
 * Em caso de configuração inválida, emite um warn e retorna os defaults.
 */
export function readSettings(logger: Logger): StoryWriterSettings {
  const config = vscode.workspace.getConfiguration('storyWriter');

  const raw = {
    llamaSwapBaseUrl: config.get<string>('llamaSwap.baseUrl'),
    requestTimeoutMs: config.get<number>('requestTimeoutMs'),
    logLevel: config.get<string>('logLevel'),
    chatMaxFileSizeBytes: config.get<number>('chat.maxFileSizeBytes'),
  };

  const result = parseSettings(raw);

  if (!result.ok) {
    logger.warn('Configuração inválida; usando defaults', { error: result.error });
  }

  return result.value;
}
