import { describe, expect, it } from 'vitest';

import { DEFAULT_SETTINGS, parseSettings } from '../../src/application/config/settings';

describe('parseSettings', () => {
  it('aceita DEFAULT_SETTINGS e retorna ok: true com o valor parseado', () => {
    const result = parseSettings(DEFAULT_SETTINGS);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual(DEFAULT_SETTINGS);
    }
  });

  it('aceita os defaults definidos no contrato (package.json)', () => {
    const contractDefaults = {
      llamaSwapBaseUrl: 'http://127.0.0.1:8080/v1',
      requestTimeoutMs: 600000,
      logLevel: 'info',
      chatMaxFileSizeBytes: 1048576,
    };

    const result = parseSettings(contractDefaults);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual(contractDefaults);
    }
  });

  it('rejeita URL inválida e retorna fallback DEFAULT_SETTINGS', () => {
    const result = parseSettings({ ...DEFAULT_SETTINGS, llamaSwapBaseUrl: 'nope' });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('llamaSwapBaseUrl');
      expect(result.value).toEqual(DEFAULT_SETTINGS);
    }
  });

  it('rejeita timeout abaixo de 1000 ms', () => {
    const result = parseSettings({ ...DEFAULT_SETTINGS, requestTimeoutMs: 999 });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.value).toEqual(DEFAULT_SETTINGS);
    }
  });

  it('rejeita logLevel fora do enum', () => {
    const result = parseSettings({ ...DEFAULT_SETTINGS, logLevel: 'silent' });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.value).toEqual(DEFAULT_SETTINGS);
    }
  });

  it('rejeita chatMaxFileSizeBytes abaixo de 1024 bytes', () => {
    const result = parseSettings({ ...DEFAULT_SETTINGS, chatMaxFileSizeBytes: 100 });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.value).toEqual(DEFAULT_SETTINGS);
    }
  });

  it('aceita valores válidos customizados', () => {
    const custom = {
      llamaSwapBaseUrl: 'http://127.0.0.1:9999/v1',
      requestTimeoutMs: 300000,
      logLevel: 'debug',
      chatMaxFileSizeBytes: 2097152,
    };

    const result = parseSettings(custom);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual(custom);
    }
  });
});
