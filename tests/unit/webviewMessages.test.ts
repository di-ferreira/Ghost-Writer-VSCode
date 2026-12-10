import { describe, expect, it } from 'vitest';
import {
  parseHostMessage,
  parseWebviewMessage,
  serializeHostMessage,
  type HostMessage,
} from '../../src/application/messages/webviewMessages';

describe('parseWebviewMessage', () => {
  it('aceita mensagem ready', () => {
    const result = parseWebviewMessage({ type: 'ready' });
    expect(result).toEqual({ ok: true, value: { type: 'ready' } });
  });

  it('aceita requestState com view válido', () => {
    const result = parseWebviewMessage({ type: 'requestState', view: 'writer' });
    expect(result.ok).toBe(true);
    if (result.ok && result.value.type === 'requestState') {
      expect(result.value.view).toBe('writer');
    }
  });

  it('rejeita requestState com view inválido', () => {
    const result = parseWebviewMessage({ type: 'requestState', view: 'invalida' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('view');
    }
  });

  it('rejeita string como mensagem', () => {
    const result = parseWebviewMessage('lixo');
    expect(result.ok).toBe(false);
  });

  it('rejeita null como mensagem', () => {
    const result = parseWebviewMessage(null);
    expect(result.ok).toBe(false);
  });

  it('aceita mensagem testConnection', () => {
    const result = parseWebviewMessage({ type: 'testConnection' });
    expect(result).toEqual({ ok: true, value: { type: 'testConnection' } });
  });

  it('aceita testConnection com campos extras (removidos)', () => {
    const result = parseWebviewMessage({ type: 'testConnection', extra: 'x' });
    expect(result).toEqual({ ok: true, value: { type: 'testConnection' } });
  });

  it('rejeita tipo desconhecido', () => {
    const result = parseWebviewMessage({ type: 'unknownType' });
    expect(result.ok).toBe(false);
  });
});

describe('parseHostMessage', () => {
  it('aceita estado com schemaVersion positivo', () => {
    const result = parseHostMessage({ type: 'state', view: 'models', schemaVersion: 1 });
    expect(result).toEqual({ ok: true, value: { type: 'state', view: 'models', schemaVersion: 1 } });
  });

  it('rejeita estado com schemaVersion zero', () => {
    const result = parseHostMessage({ type: 'state', view: 'models', schemaVersion: 0 });
    expect(result.ok).toBe(false);
  });

  it('rejeita erro com mensagem vazia', () => {
    const result = parseHostMessage({ type: 'error', message: '' });
    expect(result.ok).toBe(false);
  });

  it('aceita erro com mensagem não vazia', () => {
    const result = parseHostMessage({ type: 'error', message: 'falhou' });
    expect(result.ok).toBe(true);
  });

  it('aceita connectionResult ok com modelos', () => {
    const result = parseHostMessage({
      type: 'connectionResult',
      ok: true,
      latencyMs: 120,
      message: 'Conexão ok (2 modelos)',
      models: [
        { id: 'llama-3.1-8b', displayName: 'Llama 3.1 8B', contextLength: 8192 },
        { id: 'llama-3.1-70b', displayName: 'Llama 3.1 70B', contextLength: null },
      ],
    });
    expect(result).toEqual({
      ok: true,
      value: {
        type: 'connectionResult',
        ok: true,
        latencyMs: 120,
        message: 'Conexão ok (2 modelos)',
        models: [
          { id: 'llama-3.1-8b', displayName: 'Llama 3.1 8B', contextLength: 8192 },
          { id: 'llama-3.1-70b', displayName: 'Llama 3.1 70B', contextLength: null },
        ],
      },
    });
  });

  it('aceita connectionResult erro sem modelos', () => {
    const result = parseHostMessage({
      type: 'connectionResult',
      ok: false,
      latencyMs: 0,
      message: 'Falha na conexão: timeout',
      models: [],
    });
    expect(result.ok).toBe(true);
    if (result.ok && result.value.type === 'connectionResult') {
      expect(result.value.ok).toBe(false);
      expect(result.value.models).toEqual([]);
    }
  });

  it('rejeita connectionResult sem campo ok', () => {
    const result = parseHostMessage({
      type: 'connectionResult',
      latencyMs: 100,
      message: 'ok',
      models: [],
    });
    expect(result.ok).toBe(false);
  });

  it('rejeita connectionResult com latencyMs não numérico', () => {
    const result = parseHostMessage({
      type: 'connectionResult',
      ok: true,
      latencyMs: '100',
      message: 'ok',
      models: [],
    });
    expect(result.ok).toBe(false);
  });

  it('rejeita connectionResult com modelo inválido', () => {
    const result = parseHostMessage({
      type: 'connectionResult',
      ok: true,
      latencyMs: 100,
      message: 'ok',
      models: [{ id: 'x', displayName: 'X', contextLength: 'grande' }],
    });
    expect(result.ok).toBe(false);
  });
});

describe('serializeHostMessage', () => {
  it('serializa mensagem válida como JSON idêntico', () => {
    const message = { type: 'error', message: 'x' } satisfies HostMessage;
    const json = serializeHostMessage(message);
    expect(JSON.parse(json)).toEqual(message);
  });

  it('lança para mensagem inválida', () => {
    const invalid = { type: 'error', message: '' } as unknown as HostMessage;
    expect(() => serializeHostMessage(invalid)).toThrow();
  });

  it('serializa connectionResult como JSON idêntico', () => {
    const message = {
      type: 'connectionResult',
      ok: true,
      latencyMs: 42,
      message: 'Conexão ok (1 modelos)',
      models: [{ id: 'm1', displayName: 'M1', contextLength: null }],
    } satisfies HostMessage;
    const json = serializeHostMessage(message);
    expect(JSON.parse(json)).toEqual(message);
  });
});
