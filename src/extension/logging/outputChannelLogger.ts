import * as vscode from 'vscode';

import { describeError } from '../../application/logging/errors';
import type { Logger, LogLevel } from '../../application/ports/logger';

/**
 * Formata valores de detalhes em texto para a linha de log.
 *
 * - `Error` → objeto com `name`, `message` e `stack` serializado em JSON
 *   (propriedades de `Error` são não enumeráveis, então `JSON.stringify`
 *   direto retornaria `{}`).
 * - Qualquer outro valor → `JSON.stringify`.
 * - Falha na serialização (ex.: referência circular) → `describeError(value)`.
 */
export function formatDetails(value: unknown): string {
  if (value instanceof Error) {
    return JSON.stringify({
      name: value.name,
      message: value.message,
      stack: value.stack,
    });
  }

  try {
    const json = JSON.stringify(value);
    // `JSON.stringify` devolve `undefined` para funções, símbolos e `undefined`
    // apesar de o tipo declarado ser `string`.
    return json === undefined ? String(value) : json;
  } catch {
    return describeError(value);
  }
}

/**
 * Logger que escreve todos os níveis em um `vscode.OutputChannel`.
 *
 * Não cria o canal: o canal é fornecido pelo caller (bootstrap da
 * extensão). Formato de linha:
 *
 * ```text
 * [<ISO 8601>] [<LEVEL>] <mensagem> [ <detalhes> ]
 * ```
 */
export class OutputChannelLogger implements Logger {
  private readonly channel: vscode.OutputChannel;

  constructor(channel: vscode.OutputChannel) {
    this.channel = channel;
  }

  debug(message: string, details?: unknown): void {
    this.write('debug', message, details);
  }

  info(message: string, details?: unknown): void {
    this.write('info', message, details);
  }

  warn(message: string, details?: unknown): void {
    this.write('warn', message, details);
  }

  error(message: string, error?: unknown): void {
    this.write('error', message, error);
  }

  private write(level: LogLevel, message: string, details?: unknown): void {
    const timestamp = new Date().toISOString();
    const line = `[${timestamp}] [${level}] ${message}`;
    this.channel.appendLine(details === undefined ? line : `${line} ${formatDetails(details)}`);
  }
}
