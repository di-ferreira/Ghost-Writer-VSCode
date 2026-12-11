import { describe, expect, it } from 'vitest';
import { serializeAgentMarkdown, parseAgentMarkdown } from '../../../src/application/agents';
import type { LiteraryAgent } from '../../../src/domain/agents';

const agent: LiteraryAgent = {
  id: 'revisor',
  name: 'Revisor',
  description: 'desc',
  instructions: 'Faça isso.\nCom cuidado.',
  scope: 'project',
  modelRef: { providerId: 'llama-swap', modelId: 'm1' },
  enabledTools: ['read_file'],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('agentMarkdown', () => {
  it('serializa e parseia round-trip', () => {
    const md = serializeAgentMarkdown(agent);
    expect(md).toContain('---');
    expect(md).toContain('Faça isso.');
    const parsed = parseAgentMarkdown(md);
    expect(parsed).toEqual(agent);
  });

  it('falha sem frontmatter', () => {
    expect(() => parseAgentMarkdown('sem frontmatter')).toThrow(/frontmatter ausente/);
  });
});
