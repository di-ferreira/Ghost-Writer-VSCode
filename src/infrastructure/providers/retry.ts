/**
 * Retry genérico com backoff linear e consciência de timeout/abort.
 *
 * Usado apenas para operações GET idempotentes (ex.: listagem de modelos)
 * dos provedores de IA. O backoff é linear: o intervalo entre a tentativa
 * `n` e a `n+1` é `delayMs * n`. Cada tentativa é executada pelo chamador
 * (que aplica seu próprio timeout por chamada); o retry apenas repete a
 * tentativa e respeita o `AbortSignal` tanto nas tentativas quanto nas
 * esperas entre tentativas.
 */

export interface RetryOptions {
  /** Número total de tentativas, incluindo a primeira (>= 1). */
  readonly attempts: number;
  /**
   * Delay base em ms. O intervalo real entre a tentativa `n` e a próxima é
   * `delayMs * n` (backoff linear).
   */
  readonly delayMs: number;
  /**
   * Decide se um erro deve ser tentado novamente. O argumento `attempt` é o
   * número da tentativa que falhou (1-based). Default: retry em erros de
   * rede (`TypeError`) e em respostas HTTP 5xx / 429; `AbortError` nunca é
   * retrido.
   */
  readonly shouldRetry?: (error: unknown, attempt: number) => boolean;
  /**
   * Quando abortado, a espera entre tentativas é cancelada e o erro de
   * abort é rethrowed imediatamente.
   */
  readonly signal?: AbortSignal;
}

/** Erro de abort padrão, usado quando o signal está abortado sem erro associado. */
function abortError(signal: AbortSignal): Error {
  if (signal.reason instanceof Error) {
    return signal.reason;
  }
  return new DOMException('The operation was aborted.', 'AbortError');
}

/**
 * Default de `shouldRetry`:
 * - `TypeError`: falha de rede (fetch falhou antes de receber resposta).
 * - Erros com mensagem iniciando em `HTTP 5` (5xx) ou `HTTP 429` (rate limit),
 *   como os produzidos por `buildHttpError` dos provedores.
 * - `AbortError` (DOMException com nome `AbortError`): nunca é retrido.
 */
function defaultShouldRetry(error: unknown): boolean {
  if (error instanceof Error) {
    if (error.name === 'AbortError') {
      return false;
    }
    if (error instanceof TypeError) {
      return true;
    }
    if (error.message.startsWith('HTTP 5') || error.message.startsWith('HTTP 429')) {
      return true;
    }
  }
  return false;
}

/** Espera `ms` ms, abortando imediatamente se o signal for abortado. */
async function waitFor(ms: number, signal: AbortSignal | undefined): Promise<void> {
  if (ms <= 0) {
    return;
  }
  if (signal !== undefined && signal.aborted) {
    throw abortError(signal);
  }
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal !== undefined) {
      const onAbort = () => {
        clearTimeout(timer);
        reject(abortError(signal));
      };
      signal.addEventListener('abort', onAbort, { once: true });
    }
    timer.unref?.();
  });
}

/**
 * Executa `fn` até `attempts` vezes, esperando `delayMs * attempt` entre
 * tentativas falhas (backoff linear). Respeita `signal` durante tentativas
 * e esperas.
 */
export async function retryAsync<T>(
  fn: (attempt: number) => Promise<T>,
  options: RetryOptions,
): Promise<T> {
  const { attempts, delayMs, shouldRetry, signal } = options;
  if (!Number.isInteger(attempts) || attempts < 1) {
    throw new Error('retryAsync: "attempts" deve ser um inteiro >= 1');
  }
  if (!Number.isFinite(delayMs) || delayMs < 0) {
    throw new Error('retryAsync: "delayMs" deve ser um número finito >= 0');
  }

  const retryPredicate = shouldRetry ?? defaultShouldRetry;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn(attempt);
    } catch (error) {
      if (signal !== undefined && signal.aborted) {
        throw abortError(signal);
      }
      if (attempt >= attempts || !retryPredicate(error, attempt)) {
        throw error;
      }
      await waitFor(delayMs * attempt, signal);
    }
  }
  // Inalcançável: cada iteração retorna ou lança.
  throw new Error('retryAsync: estado inalcançável');
}
