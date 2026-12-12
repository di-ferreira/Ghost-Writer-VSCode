import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import { WorkspaceGuard, WorkspaceGuardError } from '../security/workspaceGuard';
import { diffLines, summarizeDiff, hashText } from '../rewrite';
import type { DiffLine, DiffSummary } from '../rewrite';

export type WriteKind = 'create_file' | 'edit_file' | 'rename_file';

export interface WriteProposal {
  readonly kind: WriteKind;
  readonly path: string; // workspace-relative
  readonly toPath?: string; // for rename
  readonly originalContent: string | null;
  readonly proposedContent: string | null;
  readonly originalHash: string | null;
  readonly diff: readonly DiffLine[];
  readonly summary: DiffSummary;
  readonly approved: boolean;
}

export type ApplyWriteResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'not_approved' | 'conflict' | 'invalid' | 'not_found' };

export class WorkspaceWriteTools {
  constructor(private readonly guard: WorkspaceGuard) {}

  private rel(abs: string): string {
    return path.relative(this.guard.getWorkspaceRoot(), abs).replace(/\\/g, '/');
  }

  async planCreate(relativePath: string, content: string): Promise<WriteProposal> {
    const abs = await this.guard.resolvePath(relativePath);
    try {
      await fs.lstat(abs);
      throw new WorkspaceGuardError('Arquivo já existe.');
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    }
    const diff = diffLines('', content);
    return { kind: 'create_file', path: this.rel(abs), originalContent: null, proposedContent: content, originalHash: null, diff, summary: summarizeDiff(diff), approved: false };
  }

  async planEdit(relativePath: string, newContent: string): Promise<WriteProposal> {
    const file = await this.guard.readTextFile(relativePath);
    const diff = diffLines(file.content, newContent);
    return { kind: 'edit_file', path: file.path, originalContent: file.content, proposedContent: newContent, originalHash: hashText(file.content), diff, summary: summarizeDiff(diff), approved: false };
  }

  async planRename(fromPath: string, toPath: string): Promise<WriteProposal> {
    const absFrom = await this.guard.resolvePath(fromPath);
    const absTo = await this.guard.resolvePath(toPath);
    const st = await fs.lstat(absFrom);
    if (!st.isFile()) throw new WorkspaceGuardError('Origem não é arquivo regular.');
    try { await fs.lstat(absTo); throw new WorkspaceGuardError('Destino já existe.'); } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    }
    return { kind: 'rename_file', path: this.rel(absFrom), toPath: this.rel(absTo), originalContent: null, proposedContent: null, originalHash: null, diff: [], summary: { added: 0, removed: 0, unchanged: 0 }, approved: false };
  }

  approve(proposal: WriteProposal): WriteProposal {
    return { ...proposal, approved: true };
  }

  async apply(proposal: WriteProposal): Promise<ApplyWriteResult> {
    if (!proposal.approved) return { ok: false, reason: 'not_approved' };
    try {
      if (proposal.kind === 'create_file') {
        if (proposal.proposedContent === null) return { ok: false, reason: 'invalid' };
        const abs = await this.guard.resolvePath(proposal.path);
        try { await fs.lstat(abs); return { ok: false, reason: 'conflict' }; } catch (err) {
          if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
        }
        await fs.mkdir(path.dirname(abs), { recursive: true });
        await fs.writeFile(abs, proposal.proposedContent, 'utf8');
        return { ok: true };
      }
      if (proposal.kind === 'edit_file') {
        if (proposal.proposedContent === null || proposal.originalHash === null) return { ok: false, reason: 'invalid' };
        const current = await this.guard.readTextFile(proposal.path);
        if (hashText(current.content) !== proposal.originalHash) return { ok: false, reason: 'conflict' };
        const abs = await this.guard.resolvePath(proposal.path);
        await fs.writeFile(abs, proposal.proposedContent, 'utf8');
        return { ok: true };
      }
      if (proposal.kind === 'rename_file') {
        if (!proposal.toPath) return { ok: false, reason: 'invalid' };
        const absFrom = await this.guard.resolvePath(proposal.path);
        const absTo = await this.guard.resolvePath(proposal.toPath);
        try { await fs.lstat(absTo); return { ok: false, reason: 'conflict' }; } catch (err) {
          if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
        }
        await fs.mkdir(path.dirname(absTo), { recursive: true });
        await fs.rename(absFrom, absTo);
        return { ok: true };
      }
      return { ok: false, reason: 'invalid' };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return { ok: false, reason: 'not_found' };
      throw err;
    }
  }
}
