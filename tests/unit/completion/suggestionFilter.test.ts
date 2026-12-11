import { describe, expect, it } from 'vitest';
import {
  normalizeForComparison,
  sanitizeSuggestion,
  isLowQualitySuggestion,
  filterSuggestion,
} from '../../../src/application/completion';

describe('normalizeForComparison', () => {
  it('trim e colapsa whitespace', () => {
    expect(normalizeForComparison('  hello   world  ')).toBe('hello world');
  });
});

describe('sanitizeSuggestion', () => {
  it('remove cercas markdown com linguagem', () => {
    expect(sanitizeSuggestion('```markdown\ntexto\n```')).toBe('texto');
  });

  it('remove espaços externos', () => {
    expect(sanitizeSuggestion('  olá  ')).toBe('olá');
  });
});

describe('isLowQualitySuggestion', () => {
  it('rejeita vazio/whitespace', () => {
    expect(isLowQualitySuggestion('', 'prefixo')).toBe(true);
    expect(isLowQualitySuggestion('   \n  ', 'prefixo')).toBe(true);
  });

  it('rejeita pontuação isolada', () => {
    expect(isLowQualitySuggestion('.', 'prefixo')).toBe(true);
  });

  it('rejeita sugestão igual ao final do prefixo', () => {
    expect(isLowQualitySuggestion('mundo', 'Olá mundo')).toBe(true);
  });

  it('rejeita sugestão que repete o prefixo inteiro', () => {
    expect(isLowQualitySuggestion('Olá mundo', 'Olá mundo')).toBe(true);
  });

  it('aceita sugestão válida', () => {
    expect(isLowQualitySuggestion(' e então tudo mudou.', 'Era uma vez')).toBe(false);
  });
});

describe('filterSuggestion', () => {
  it('retorna null para sugestão vazia', () => {
    expect(filterSuggestion('   ', 'abc')).toBeNull();
  });

  it('sanitiza e retorna sugestão válida', () => {
    expect(filterSuggestion('```txt\ncontinuação\n```', 'Era uma vez')).toBe('continuação');
  });

  it('retorna null quando sanitizado fica vazio', () => {
    expect(filterSuggestion('```\n```', 'abc')).toBeNull();
  });
});
