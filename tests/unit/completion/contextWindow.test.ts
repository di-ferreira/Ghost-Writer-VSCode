import { describe, expect, it } from 'vitest';
import { extractCompletionContext } from '../../../src/application/completion';

describe('extractCompletionContext', () => {
  it('retorna texto inalterado quando dentro do limite', () => {
    expect(extractCompletionContext('antes', 'depois', 10)).toEqual({
      prefix: 'antes',
      suffix: 'depois',
    });
  });

  it('mantém o final do prefixo quando excede o limite', () => {
    expect(extractCompletionContext('12345ABCDE', 'xyz', 5)).toEqual({
      prefix: 'ABCDE',
      suffix: 'xyz',
    });
  });

  it('mantém o início do sufixo quando excede o limite', () => {
    expect(extractCompletionContext('abc', '12345ABCDE', 5)).toEqual({
      prefix: 'abc',
      suffix: '12345',
    });
  });

  it('trunca prefixo e sufixo quando ambos excedem o limite', () => {
    expect(extractCompletionContext('PREFIXO_LONGO', 'SUFIXO_LONGO', 4)).toEqual({
      prefix: 'ONGO',
      suffix: 'SUFI',
    });
  });

  it('maxChars 0 retorna strings vazias', () => {
    expect(extractCompletionContext('abc', 'def', 0)).toEqual({
      prefix: '',
      suffix: '',
    });
  });
});
