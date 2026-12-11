export type LiteraryAgentScope = 'project' | 'global';

export interface LiteraryAgent {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly instructions: string;
  readonly scope: LiteraryAgentScope;
  readonly modelRef?: { readonly providerId: string; readonly modelId: string };
  readonly enabledTools: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateLiteraryAgentInput {
  readonly name: string;
  readonly description?: string;
  readonly instructions: string;
  readonly scope: LiteraryAgentScope;
  readonly modelRef?: { readonly providerId: string; readonly modelId: string };
  readonly enabledTools?: readonly string[];
  readonly now?: Date;
}

export function normalizeAgentName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

export function createLiteraryAgentId(name: string): string {
  const slug = normalizeAgentName(name)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'agent';
}

export function createLiteraryAgent(input: CreateLiteraryAgentInput): LiteraryAgent {
  const name = normalizeAgentName(input.name);
  if (!name) throw new Error('Nome do agente é obrigatório.');
  const instructions = input.instructions.trim();
  if (!instructions) throw new Error('Instruções do agente são obrigatórias.');
  const now = (input.now ?? new Date()).toISOString();
  return {
    id: createLiteraryAgentId(name),
    name,
    description: (input.description ?? '').trim(),
    instructions,
    scope: input.scope,
    modelRef: input.modelRef,
    enabledTools: [...(input.enabledTools ?? [])],
    createdAt: now,
    updatedAt: now,
  };
}

export function updateLiteraryAgent(
  existing: LiteraryAgent,
  patch: Partial<Pick<LiteraryAgent, 'name' | 'description' | 'instructions' | 'modelRef' | 'enabledTools'>>,
  now: Date = new Date(),
): LiteraryAgent {
  const name = patch.name !== undefined ? normalizeAgentName(patch.name) : existing.name;
  if (!name) throw new Error('Nome do agente é obrigatório.');
  const instructions = patch.instructions !== undefined ? patch.instructions.trim() : existing.instructions;
  if (!instructions) throw new Error('Instruções do agente são obrigatórias.');
  return {
    ...existing,
    name,
    description: patch.description !== undefined ? patch.description.trim() : existing.description,
    instructions,
    modelRef: patch.modelRef !== undefined ? patch.modelRef : existing.modelRef,
    enabledTools: patch.enabledTools !== undefined ? [...patch.enabledTools] : existing.enabledTools,
    updatedAt: now.toISOString(),
  };
}
