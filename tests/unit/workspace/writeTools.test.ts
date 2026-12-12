import { describe, expect, it } from 'vitest';
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { WorkspaceGuard } from '../../../src/application/security';
import { WorkspaceWriteTools } from '../../../src/application/workspace';

async function setup() {
  const root = await mkdtemp(path.join(os.tmpdir(), 'sw-write-'));
  const guard = new WorkspaceGuard({ workspaceRoot: root });
  const tools = new WorkspaceWriteTools(guard);
  return { root, tools };
}

describe('WorkspaceWriteTools', () => {
  it('create exige aprovação e cria arquivo', async () => {
    const { root, tools } = await setup();
    try {
      const proposal = await tools.planCreate('a.txt', 'hello');
      expect(proposal.approved).toBe(false);
      expect(await tools.apply(proposal)).toEqual({ ok: false, reason: 'not_approved' });
      expect(await tools.apply(tools.approve(proposal))).toEqual({ ok: true });
      expect(await readFile(path.join(root, 'a.txt'), 'utf8')).toBe('hello');
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it('edit detecta conflito de versão', async () => {
    const { root, tools } = await setup();
    try {
      await writeFile(path.join(root, 'a.txt'), 'v1', 'utf8');
      const proposal = await tools.planEdit('a.txt', 'v2');
      await writeFile(path.join(root, 'a.txt'), 'v3', 'utf8'); // changed
      expect(await tools.apply(tools.approve(proposal))).toEqual({ ok: false, reason: 'conflict' });
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it('rename move arquivo quando aprovado', async () => {
    const { root, tools } = await setup();
    try {
      await writeFile(path.join(root, 'a.txt'), 'x', 'utf8');
      const proposal = await tools.planRename('a.txt', 'b.txt');
      expect(await tools.apply(tools.approve(proposal))).toEqual({ ok: true });
      expect(await readFile(path.join(root, 'b.txt'), 'utf8')).toBe('x');
    } finally { await rm(root, { recursive: true, force: true }); }
  });
});
