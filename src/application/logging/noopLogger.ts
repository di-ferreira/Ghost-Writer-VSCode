import type { Logger, LogLevel } from '../ports/logger';

/**
 * Entrada de log registrada em memória.
 *
 * Usada em testes para verificar níveis, mensagens e detalhes sem
 * dependência de VS Code ou console.
 */
export interface LogEntry {
  readonly level: LogLevel;
  readonly message: string;
  readonly details?: unknown;
}

/**
 * Logger que não faz nada.
 *
 * Útil como valor padrão quando o logging está desativado ou em
 * contextos em que nenhuma implementação real está disponível.
 */
export const noopLogger: Logger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

/**
 * Logger que registra todos os eventos em memória.
 *
 * O getter `entries` retorna uma cópia congelada do array interno:
 * mutar o array retornado (adicionar/remover itens) não afeta o logger.
 * O congelamento é raso — os objetos `LogEntry` são compartilhados.
 */
export class RecordingLogger implements Logger {
  private readonly internal: LogEntry[] = [];

  debug(message: string, details?: unknown): void {
    this.internal.push({ level: 'debug', message, details });
  }

  info(message: string, details?: unknown): void {
    this.internal.push({ level: 'info', message, details });
  }

  warn(message: string, details?: unknown): void {
    this.internal.push({ level: 'warn', message, details });
  }

  error(message: string, error?: unknown): void {
    this.internal.push({ level: 'error', message, details: error });
  }

  get entries(): readonly LogEntry[] {
    return Object.freeze([...this.internal]);
  }
}
