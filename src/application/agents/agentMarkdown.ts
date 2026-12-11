import type { LiteraryAgent } from '../../domain/agents/literaryAgent';

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

export function serializeAgentMarkdown(agent: LiteraryAgent): string {
  const meta = {
    id: agent.id,
    name: agent.name,
    description: agent.description,
    scope: agent.scope,
    modelRef: agent.modelRef ?? null,
    enabledTools: [...agent.enabledTools],
    createdAt: agent.createdAt,
    updatedAt: agent.updatedAt,
  };
  return `---\n${JSON.stringify(meta, null, 2)}\n---\n\n${agent.instructions}\n`;
}

export function parseAgentMarkdown(content: string): LiteraryAgent {
  const match = content.match(FRONTMATTER_RE);
  if (!match) {
    throw new Error('Arquivo de agente inválido: frontmatter ausente.');
  }
  const rawMeta = match[1] ?? '{}';
  const body = (match[2] ?? '').trim();
  let meta: unknown;
  try {
    meta = JSON.parse(rawMeta);
  } catch {
    throw new Error('Arquivo de agente inválido: frontmatter JSON inválido.');
  }
  if (!meta || typeof meta !== 'object') {
    throw new Error('Arquivo de agente inválido: frontmatter deve ser objeto.');
  }
  const m = meta as Record<string, unknown>;
  const id = typeof m.id === 'string' ? m.id : '';
  const name = typeof m.name === 'string' ? m.name : '';
  const description = typeof m.description === 'string' ? m.description : '';
  const scope = m.scope === 'project' || m.scope === 'global' ? m.scope : null;
  const instructions = body;
  const createdAt = typeof m.createdAt === 'string' ? m.createdAt : '';
  const updatedAt = typeof m.updatedAt === 'string' ? m.updatedAt : '';
  const enabledTools = Array.isArray(m.enabledTools) ? m.enabledTools.filter((v): v is string => typeof v === 'string') : [];
  const modelRef = parseModelRef(m.modelRef);

  if (!id || !name || !scope || !instructions || !createdAt || !updatedAt) {
    throw new Error('Arquivo de agente inválido: campos obrigatórios ausentes.');
  }
  return { id, name, description, instructions, scope, modelRef, enabledTools, createdAt, updatedAt };
}

function parseModelRef(value: unknown): { providerId: string; modelId: string } | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const r = value as Record<string, unknown>;
  if (typeof r.providerId === 'string' && typeof r.modelId === 'string') {
    return { providerId: r.providerId, modelId: r.modelId };
  }
  return undefined;
}
