import type { LiteraryAgent } from '../../domain/agents/literaryAgent';
import { parseLiteraryAgent } from './agentSchema';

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
  const m: Record<string, unknown> = { ...(meta as Record<string, unknown>), instructions: body };
  if (m['modelRef'] === null) {
    delete m['modelRef'];
  }
  return parseLiteraryAgent(m);
}
