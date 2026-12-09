import * as vscode from 'vscode';

import { describeError } from '../../application/logging/errors';
import { redactSensitiveText } from '../../application/logging/redact';
import type { Logger, LogLevel } from '../../application/ports/logger';

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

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
      name: redactSensitiveText(value.name),
      message: redactSensitiveText(value.message),
      stack: typeof value.stack === 'string' ? redactSensitiveText(value.stack) : value.stack,
    });
  }

  try {
    const json = JSON.stringify(value);
    // `JSON.stringify` devolve `undefined` para funções, símbolos e `undefined`
    // apesar de o tipo declarado ser `string`.
    const text = json === undefined ? String(value) : json;
    return redactSensitiveText(text);
  } catch {
    return redactSensitiveText(describeError(value));
  }
}

/**
 * Logger que escreve em um `vscode.OutputChannel`.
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
  private minLevel: LogLevel;

  constructor(channel: vscode.OutputChannel, minLevel: LogLevel = 'debug') {
    this.channel = channel;
    this.minLevel = minLevel;
  }

  setMinLevel(level: LogLevel): void {
    this.minLevel = level;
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
    if (LEVEL_ORDER[level] < LEVEL_ORDER[this.minLevel]) {
      return;
    }
    const timestamp = new Date().toISOString();
    const safeMessage = redactSensitiveText(message);
    const line = `[${timestamp}] [${level}] ${safeMessage}`;
    this.channel.appendLine(details === undefined ? line : `${line} ${formatDetails(details)}`);
  }
}
