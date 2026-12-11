import { describe, expect, it } from 'vitest';
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { WorkspaceGuard } from '../../../src/application/security';
import { WorkspaceReadTools } from '../../../src/application/workspace';

describe('WorkspaceReadTools', () => {
  it('lista, lê e busca arquivos', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'sw-read-'));
    try {
      await mkdir(path.join(root, 'docs'));
      await writeFile(path.join(root, 'docs/a.md'), 'Olá mundo\nsegunda linha', 'utf8');
      const tools = new WorkspaceReadTools(new WorkspaceGuard({ workspaceRoot: root }));
      const list = await tools.listFiles('.');
      expect(list.some((e) => e.path === 'docs/a.md')).toBe(true);
      const file = await tools.readFile('docs/a.md');
      expect(file.content).toContain('Olá mundo');
      const hits = await tools.searchFiles('mundo');
      expect(hits[0]).toMatchObject({ path: 'docs/a.md', line: 1 });
    } finally { await rm(root, { recursive: true, force: true }); }
  });
});
