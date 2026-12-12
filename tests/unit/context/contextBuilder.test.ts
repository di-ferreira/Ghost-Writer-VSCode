import { describe, expect, it } from 'vitest';
import { buildContext, entityToContextItem, estimateTokensFromChars, renderContext } from '../../../src/application/context';
import { createCharacter } from '../../../src/domain/literary-context';

describe('context builder', () => {
  it('estima tokens por chars', () => {
    expect(estimateTokensFromChars(8)).toBe(2);
  });

  it('monta contexto respeitando orçamento e prioridade (greedy skip)', () => {
    const a = { id: 'a', kind: 'character', text: 'A'.repeat(50), priority: 1 };
    const b = { id: 'b', kind: 'location', text: 'B'.repeat(10), priority: 10 };
    const c = { id: 'c', kind: 'glossary', text: 'C'.repeat(30), priority: 5 };
    const built = buildContext([a, b, c], { maxChars: 60 });
    // ordem por prioridade: b(10), c(30), a(50) => inclui b+c=40, pula a (não cabe)
    expect(built.included.map((i) => i.id)).toEqual(['b', 'c']);
    expect(built.omitted).toBe(1);
    expect(built.totalChars).toBe(40);
  });

  it('converte entidade e renderiza', () => {
    const item = entityToContextItem(createCharacter({ name: 'Ana', description: 'Heroína', role: 'protagonista' }), 5);
    expect(item.text).toContain('Ana');
    expect(renderContext({ included: [item], omitted: 0, totalChars: item.text.length })).toContain('[character]');
  });
});
