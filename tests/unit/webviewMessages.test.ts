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
});
