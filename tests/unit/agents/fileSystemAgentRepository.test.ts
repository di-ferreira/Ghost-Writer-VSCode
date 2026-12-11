import { describe, expect, it } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { FileSystemAgentRepository } from '../../../src/infrastructure/agents';
import type { LiteraryAgent } from '../../../src/domain/agents';

const agent: LiteraryAgent = {
  id: 'revisor',
  name: 'Revisor',
  description: '',
  instructions: 'Instr',
  scope: 'project',
  enabledTools: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('FileSystemAgentRepository', () => {
  it('salva, lista, lê e remove agente de projeto', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'sw-agent-'));
    try {
      const repo = new FileSystemAgentRepository({ projectRoot: root, globalRoot: path.join(root, 'global') });
      await repo.save(agent);
      expect((await repo.list('project')).map((a) => a.id)).toEqual(['revisor']);
      expect((await repo.get('project', 'revisor'))?.name).toBe('Revisor');
      await repo.remove('project', 'revisor');
      expect(await repo.get('project', 'revisor')).toBeNull();
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
