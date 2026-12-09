export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/** Porta de logging. Não conhece VS Code nem console. */
export interface Logger {
  debug(message: string, details?: unknown): void;
  info(message: string, details?: unknown): void;
  warn(message: string, details?: unknown): void;
  error(message: string, error?: unknown): void;
}
