import { describe, expect, it } from 'vitest';
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { FileSystemAgentRepository } from '../../../src/infrastructure/agents';
import { parseAgentMarkdown } from '../../../src/application/agents';

describe('agent persistence robustness', () => {
  it('ignora arquivo inválido na listagem', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'sw-agent-'));
    try {
      const repo = new FileSystemAgentRepository({ projectRoot: root, globalRoot: path.join(root, 'g') });
      const dir = path.join(root, '.writer-ai', 'agents');
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, 'bad.md'), 'no frontmatter', 'utf8');
      expect(await repo.list('project')).toEqual([]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('rejeita frontmatter sem campos obrigatórios', () => {
    expect(() => parseAgentMarkdown('---\n{"id":"x"}\n---\n\nbody')).toThrow();
  });
});
