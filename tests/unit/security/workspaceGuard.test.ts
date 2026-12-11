import { describe, expect, it } from 'vitest';
import { mkdtemp, rm, writeFile, symlink } from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { WorkspaceGuard, WorkspaceGuardError, isBinaryBuffer } from '../../../src/application/security';

describe('WorkspaceGuard', () => {
  it('resolve caminho dentro do workspace', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'sw-ws-'));
    try {
      const guard = new WorkspaceGuard({ workspaceRoot: root });
      const resolved = await guard.resolvePath('a/b.txt');
      expect(resolved).toBe(path.join(root, 'a', 'b.txt'));
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it('bloqueia path traversal', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'sw-ws-'));
    try {
      const guard = new WorkspaceGuard({ workspaceRoot: root });
      await expect(guard.resolvePath('../x.txt')).rejects.toBeInstanceOf(WorkspaceGuardError);
      await expect(guard.resolvePath('a/../../x.txt')).rejects.toBeInstanceOf(WorkspaceGuardError);
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it('bloqueia null byte', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'sw-ws-'));
    try {
      const guard = new WorkspaceGuard({ workspaceRoot: root });
      await expect(guard.resolvePath('a\0b.txt')).rejects.toBeInstanceOf(WorkspaceGuardError);
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it('bloqueia arquivo grande e binário', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'sw-ws-'));
    try {
      const guard = new WorkspaceGuard({ workspaceRoot: root, maxFileBytes: 4 });
      await writeFile(path.join(root, 'big.txt'), '12345', 'utf8');
      await expect(guard.readTextFile('big.txt')).rejects.toThrow(/limite/);
      await writeFile(path.join(root, 'bin.dat'), Buffer.from([65, 0, 66]));
      await expect(guard.readTextFile('bin.dat')).rejects.toThrow(/binário/);
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it('detecta binário por NUL', () => {
    expect(isBinaryBuffer(Buffer.from('hello'))).toBe(false);
    expect(isBinaryBuffer(Buffer.from([0x68, 0x00, 0x69]))).toBe(true);
  });

  it('bloqueia symlink escapando do workspace quando suportado', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'sw-ws-'));
    const outside = await mkdtemp(path.join(os.tmpdir(), 'sw-out-'));
    try {
      await writeFile(path.join(outside, 'secret.txt'), 'x', 'utf8');
      const link = path.join(root, 'leak.txt');
      try {
        await symlink(path.join(outside, 'secret.txt'), link);
      } catch {
        return;
      }
      const guard = new WorkspaceGuard({ workspaceRoot: root });
      await expect(guard.resolvePath('leak.txt')).rejects.toBeInstanceOf(WorkspaceGuardError);
    } finally {
      await rm(root, { recursive: true, force: true });
      await rm(outside, { recursive: true, force: true });
    }
  });
});

