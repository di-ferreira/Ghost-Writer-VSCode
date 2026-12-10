import { describe, expect, it, vi } from 'vitest';
import { retryAsync } from '../../../src/infrastructure/providers/retry';

describe('retryAsync', () => {
  it('sucesso na primeira tentativa não dispara retry', async () => {
    const fn = vi.fn(async () => 'ok');

    const result = await retryAsync(fn, { attempts: 3, delayMs: 10 });

    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(1);
  });

  it('reexecuta após falha transitória e retorna o resultado da tentativa bem-sucedida', async () => {
    const fn = vi.fn(async (_attempt: number) => {
      if (_attempt === 1) {
        throw new TypeError('fetch failed');
      }
      return 'recovered';
    });

    const result = await retryAsync(fn, { attempts: 3, delayMs: 1 });

    expect(result).toBe('recovered');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('não reexecuta em AbortError', async () => {
    const abortError = new DOMException('The operation was aborted.', 'AbortError');
    const fn = vi.fn(async () => {
      throw abortError;
    });

    await expect(
      retryAsync(fn, { attempts: 3, delayMs: 10 }),
    ).rejects.toThrow(abortError);

    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('respeita o máximo de tentativas e lança o último erro', async () => {
    const lastError = new Error('HTTP 500 Internal Server Error');
    const fn = vi.fn(async () => {
      throw lastError;
    });

    await expect(
      retryAsync(fn, { attempts: 3, delayMs: 1 }),
    ).rejects.toThrow(lastError);

    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('aborta durante a espera entre tentativas', async () => {
    const controller = new AbortController();
    const fn = vi.fn(async () => {
      throw new TypeError('fetch failed');
    });

    const promise = retryAsync(fn, {
      attempts: 3,
      delayMs: 100,
      signal: controller.signal,
    });
    setTimeout(() => controller.abort(), 10);

    let rejected: unknown;
    try {
      await promise;
    } catch (err) {
      rejected = err;
    }

    expect(rejected).toBeInstanceOf(DOMException);
    expect((rejected as DOMException).name).toBe('AbortError');
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
