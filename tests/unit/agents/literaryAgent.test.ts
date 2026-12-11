import { describe, expect, it } from 'vitest';
import { createLiteraryAgent, createLiteraryAgentId, updateLiteraryAgent } from '../../../src/domain/agents';

describe('literaryAgent', () => {
  it('cria agente com id slug e timestamps', () => {
    const agent = createLiteraryAgent({
      name: '  Revisor  de  Estilo  ',
      description: '  d  ',
      instructions: '  Seja direto.  ',
      scope: 'project',
      now: new Date('2026-01-01T00:00:00Z'),
    });
    expect(agent.id).toBe('revisor-de-estilo');
    expect(agent.name).toBe('Revisor de Estilo');
    expect(agent.description).toBe('d');
    expect(agent.instructions).toBe('Seja direto.');
    expect(agent.createdAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('rejeita nome/instruções vazios', () => {
    expect(() => createLiteraryAgent({ name: ' ', instructions: 'x', scope: 'project' })).toThrow(/Nome/);
    expect(() => createLiteraryAgent({ name: 'A', instructions: ' ', scope: 'project' })).toThrow(/Instruções/);
  });

  it('gera id fallback', () => {
    expect(createLiteraryAgentId('***')).toBe('agent');
  });

  it('atualiza mantendo createdAt e trocando updatedAt', () => {
    const base = createLiteraryAgent({ name: 'A', instructions: 'i', scope: 'global', now: new Date('2026-01-01T00:00:00Z') });
    const updated = updateLiteraryAgent(base, { name: 'B', description: 'desc' }, new Date('2026-01-02T00:00:00Z'));
    expect(updated.id).toBe('a');
    expect(updated.name).toBe('B');
    expect(updated.description).toBe('desc');
    expect(updated.createdAt).toBe('2026-01-01T00:00:00.000Z');
    expect(updated.updatedAt).toBe('2026-01-02T00:00:00.000Z');
  });
});
