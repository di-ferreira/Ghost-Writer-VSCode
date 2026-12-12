export interface LiteraryEntityBase {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly tags: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface Character extends LiteraryEntityBase { readonly kind: 'character'; readonly role?: string; }
export interface Location extends LiteraryEntityBase { readonly kind: 'location'; }
export interface GlossaryEntry extends LiteraryEntityBase { readonly kind: 'glossary'; readonly term: string; }
export interface TimelineEvent extends LiteraryEntityBase { readonly kind: 'timeline'; readonly when?: string; }
export interface WorldbuildingNote extends LiteraryEntityBase { readonly kind: 'worldbuilding'; }

export type LiteraryContextEntity = Character | Location | GlossaryEntry | TimelineEvent | WorldbuildingNote;
export type LiteraryContextKind = LiteraryContextEntity['kind'];

export function slugId(name: string): string {
  const slug = name.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  return slug || 'item';
}

function base(name: string, description = '', tags: readonly string[] = [], now?: Date) {
  const n = name.trim();
  if (!n) throw new Error('Nome é obrigatório.');
  const ts = (now ?? new Date()).toISOString();
  return { id: slugId(n), name: n, description: description.trim(), tags: [...tags], createdAt: ts, updatedAt: ts };
}

export function createCharacter(input: { name: string; description?: string; role?: string; tags?: readonly string[]; now?: Date }): Character {
  return { ...base(input.name, input.description, input.tags, input.now), kind: 'character', role: input.role };
}
export function createLocation(input: { name: string; description?: string; tags?: readonly string[]; now?: Date }): Location {
  return { ...base(input.name, input.description, input.tags, input.now), kind: 'location' };
}
export function createGlossaryEntry(input: { name: string; term?: string; description?: string; tags?: readonly string[]; now?: Date }): GlossaryEntry {
  const b = base(input.name, input.description, input.tags, input.now);
  return { ...b, kind: 'glossary', term: (input.term ?? input.name).trim() || b.name };
}
export function createTimelineEvent(input: { name: string; when?: string; description?: string; tags?: readonly string[]; now?: Date }): TimelineEvent {
  return { ...base(input.name, input.description, input.tags, input.now), kind: 'timeline', when: input.when };
}
export function createWorldbuildingNote(input: { name: string; description?: string; tags?: readonly string[]; now?: Date }): WorldbuildingNote {
  return { ...base(input.name, input.description, input.tags, input.now), kind: 'worldbuilding' };
}
