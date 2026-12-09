/**
 * Conversão e descrição de erros de forma uniforme e segura.
 *
 * Funções puras, sem dependência de VS Code, React ou SDK de
 * provedor. Todas aceitam `unknown` e nunca lançam: o objetivo é
 * transformar qualquer valor em uma representação de erro confiável
 * para log e mensagens ao usuário.
 */

/**
 * Converte qualquer valor em um `Error`.
 *
 * - `Error` → devolve o mesmo objeto.
 * - `string` → `new Error(value)`.
 * - Objeto com `message: string` → `new Error(message)`; se houver
 *   `name: string`, o nome é preservado.
 * - Qualquer outro → `new Error('Erro desconhecido', { cause: value })`.
 */
export function toError(value: unknown): Error {
  if (value instanceof Error) {
    return value;
  }

  if (typeof value === 'string') {
    return new Error(value);
  }

  if (typeof value === 'object' && value !== null) {
    const record = value as { message?: unknown; name?: unknown };
    const name = typeof record.name === 'string' ? record.name : undefined;
    if (typeof record.message === 'string') {
      const error = new Error(record.message);
      if (name !== undefined) {
        error.name = name;
      }
      return error;
    }
    // Objetos só com `name` (ex.: `{ name: 'AbortError' }`) também preservam o nome.
    if (name !== undefined) {
      const error = new Error(name);
      error.name = name;
      return error;
    }
  }

  return new Error('Erro desconhecido', { cause: value });
}

/**
 * Descreve um erro como `"<name>: <message>"`, acrescentando
 * `" (causa: <name>: <message>)"` quando existe `cause` — apenas um
 * nível. Nunca lança.
 */
export function describeError(value: unknown): string {
  const error = toError(value);
  let description = `${error.name}: ${error.message}`;

  const cause = (error as { cause?: unknown }).cause;
  if (cause !== undefined && cause !== null) {
    const causeError = toError(cause);
    description += ` (causa: ${causeError.name}: ${causeError.message})`;
  }

  return description;
}

/**
 * Indica se o valor representa um erro de abort/cancelamento
 * (`AbortError` ou `CanceledError`).
 */
export function isAbortError(value: unknown): boolean {
  const name = toError(value).name;
  return name === 'AbortError' || name === 'CanceledError';
}
