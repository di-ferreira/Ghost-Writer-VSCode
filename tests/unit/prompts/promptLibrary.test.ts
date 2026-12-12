import { describe, expect, it } from 'vitest';
import { createPromptTemplate, extractPromptVariables, renderPromptTemplate } from '../../../src/application/prompts';

describe('prompt library', () => {
  it('extrai e renderiza variáveis', () => {
    const tpl = 'Olá {{nome}} em {{lugar}}';
    expect(extractPromptVariables(tpl)).toEqual(['nome', 'lugar']);
    expect(renderPromptTemplate(tpl, { nome: 'Ana', lugar: 'Porto' })).toBe('Olá Ana em Porto');
  });

  it('cria template', () => {
    const p = createPromptTemplate({ id: 'p1', name: 'Cena', template: 'Cena com {{personagem}}' });
    expect(p.variables).toEqual(['personagem']);
  });
});
