import { describe, expect, it } from 'vitest';
import { parseLiteraryAgent } from '../../../src/application/agents';

describe('literaryAgentSchema', () => {
  it('aceita agente válido', () => {
    const a = parseLiteraryAgent({
      id: 'a1', name: 'A', description: '', instructions: 'i', scope: 'project',
      enabledTools: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
    });
    expect(a.id).toBe('a1');
  });

  it('rejeita id inválido', () => {
    expect(() => parseLiteraryAgent({
      id: 'Bad ID', name: 'A', description: '', instructions: 'i', scope: 'project',
      enabledTools: [], createdAt: 'x', updatedAt: 'x'
    })).toThrow();
  });
});
