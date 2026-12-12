import { describe, expect, it } from 'vitest';
import { createCharacter, createGlossaryEntry, createLocation, createTimelineEvent, createWorldbuildingNote } from '../../../src/domain/literary-context';

describe('literary context entities', () => {
  it('cria entidades com kind e id', () => {
    const c = createCharacter({ name: 'Ana', description: 'Protagonista', role: 'protagonista', now: new Date('2026-01-01T00:00:00Z') });
    expect(c).toMatchObject({ kind: 'character', id: 'ana', role: 'protagonista' });
    expect(createLocation({ name: 'Porto' }).kind).toBe('location');
    expect(createGlossaryEntry({ name: 'Mana', term: 'Mana' }).term).toBe('Mana');
    expect(createTimelineEvent({ name: 'Batalha', when: 'Ano 2' }).when).toBe('Ano 2');
    expect(createWorldbuildingNote({ name: 'Regra' }).kind).toBe('worldbuilding');
  });
});
