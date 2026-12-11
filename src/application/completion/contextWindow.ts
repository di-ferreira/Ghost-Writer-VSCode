/**
 * Extração da janela de contexto para autocomplete inline.
 *
 * Módulo puro: recebe o texto antes e depois do cursor e devolve um
 * prefixo/sufixo limitado em tamanho. Quando o limite é ultrapassado,
 * mantém o FINAL do prefixo (mais próximo do cursor) e o INÍCIO do
 * sufixo (mais próximo do cursor).
 */

export interface CompletionContext {
  readonly prefix: string;
  readonly suffix: string;
}

/**
 * Extrai a janela de contexto ao redor do cursor.
 */
export function extractCompletionContext(
  textBeforeCursor: string,
  textAfterCursor: string,
  maxChars: number,
): CompletionContext {
  const safeMax = Math.max(0, Math.floor(maxChars));
  if (safeMax === 0) {
    return { prefix: '', suffix: '' };
  }
  if (textBeforeCursor.length <= safeMax && textAfterCursor.length <= safeMax) {
    return { prefix: textBeforeCursor, suffix: textAfterCursor };
  }

  return {
    prefix: textBeforeCursor.slice(-safeMax),
    suffix: textAfterCursor.slice(0, safeMax),
  };
}
