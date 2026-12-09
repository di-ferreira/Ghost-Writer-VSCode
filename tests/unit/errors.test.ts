import { describe, expect, it } from 'vitest';

import { describeError, isAbortError, toError } from '../../src/application/logging/errors';

describe('toError', () => {
  it('retorna a mesma instância quando o valor já é Error', () => {
    const error = new Error('boom');
    expect(toError(error)).toBe(error);
  });

  it('converte string em Error com a mensagem correspondente', () => {
    const error = toError('falha');
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('falha');
    expect(error.name).toBe('Error');
  });

  it('converte objeto com message em Error usando o message', () => {
    const error = toError({ message: 'x' });
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('x');
    expect(error.name).toBe('Error');
  });

  it('preserva o name quando o objeto tem name e message', () => {
    const error = toError({ name: 'CustomError', message: 'x' });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('CustomError');
    expect(error.message).toBe('x');
  });

  it('preserva o name quando o objeto tem apenas name', () => {
    const error = toError({ name: 'AbortError' });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('AbortError');
    expect(error.message).toBe('AbortError');
  });

  it('converte null em Error com mensagem genérica e causa original', () => {
    const error = toError(null);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('Erro desconhecido');
    expect(error.cause).toBe(null);
  });

  it('converte número em Error com mensagem genérica e causa original', () => {
    const error = toError(42);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('Erro desconhecido');
    expect(error.cause).toBe(42);
  });
});

describe('describeError', () => {
  it('descreve Error simples como "<name>: <message>"', () => {
    expect(describeError(new Error('boom'))).toBe('Error: boom');
  });

  it('descreve erro com name personalizado', () => {
    const error = new Error('x');
    error.name = 'CustomError';
    expect(describeError(error)).toBe('CustomError: x');
  });

  it('descreve string como "Error: <string>"', () => {
    expect(describeError('falha')).toBe('Error: falha');
  });

  it('acrescenta a causa quando existe', () => {
    const error = new Error('outer', { cause: new Error('inner') });
    expect(describeError(error)).toBe('Error: outer (causa: Error: inner)');
  });

  it('acrescenta a causa apenas um nível (causa não causa recursão)', () => {
    const inner = new Error('inner');
    const outer = new Error('outer', { cause: inner });
    inner.cause = outer;
    expect(describeError(outer)).toBe('Error: outer (causa: Error: inner)');
  });

  it('nunca lança mesmo com causa circular', () => {
    const circular: { self?: unknown } = {};
    circular.self = circular;
    const error = new Error('outer', { cause: circular });
    expect(() => describeError(error)).not.toThrow();
  });

  it('descreve null sem causa como mensagem genérica', () => {
    expect(describeError(null)).toBe('Error: Erro desconhecido');
  });
});

describe('isAbortError', () => {
  it('reconhece AbortError', () => {
    const error = new Error('cancelado');
    error.name = 'AbortError';
    expect(isAbortError(error)).toBe(true);
  });

  it('reconhece CanceledError', () => {
    const error = new Error('cancelado');
    error.name = 'CanceledError';
    expect(isAbortError(error)).toBe(true);
  });

  it('reconhece objeto com name de abort', () => {
    expect(isAbortError({ name: 'AbortError', message: 'cancelado' })).toBe(true);
  });

  it('reconhece objeto com name de abort sem message', () => {
    expect(isAbortError({ name: 'AbortError' })).toBe(true);
  });

  it('nega erro comum', () => {
    expect(isAbortError(new Error('boom'))).toBe(false);
  });

  it('nega string mesmo com texto similar', () => {
    expect(isAbortError('AbortError')).toBe(false);
  });
});
