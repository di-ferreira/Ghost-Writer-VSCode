import { describe, expect, it } from 'vitest';
import { appendSessionMessage, createSession, pruneSessions } from '../../../src/application/sessions';

describe('session store', () => {
  it('cria e adiciona mensagem', () => {
    const s = createSession({ id: '1', title: 'T', now: new Date('2026-01-01T00:00:00Z') });
    const s2 = appendSessionMessage(s, { role: 'user', content: 'oi' }, new Date('2026-01-01T00:01:00Z'));
    expect(s2.messages).toHaveLength(1);
    expect(s2.updatedAt).toBe('2026-01-01T00:01:00.000Z');
  });

  it('prune por retenção', () => {
    const a = { ...createSession({ id: 'a', title: 'A' }), updatedAt: '2026-01-01T00:00:00.000Z' };
    const b = { ...createSession({ id: 'b', title: 'B' }), updatedAt: '2026-01-02T00:00:00.000Z' };
    expect(pruneSessions([a, b], 1).map((s) => s.id)).toEqual(['b']);
  });
});
