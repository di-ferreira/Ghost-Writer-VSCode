import { promises as fs } from 'node:fs';
import * as path from 'node:path';

export class WorkspaceGuardError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkspaceGuardError';
  }
}

export interface WorkspaceGuardOptions {
  readonly workspaceRoot: string;
  readonly maxFileBytes?: number;
}

export class WorkspaceGuard {
  private readonly root: string;
  private readonly maxFileBytes: number;

  constructor(options: WorkspaceGuardOptions) {
    this.root = path.resolve(options.workspaceRoot);
    this.maxFileBytes = options.maxFileBytes ?? 1024 * 1024;
  }

  getWorkspaceRoot(): string {
    return this.root;
  }

  async resolvePath(inputPath: string): Promise<string> {
    if (!inputPath || inputPath.trim().length === 0) {
      throw new WorkspaceGuardError('Caminho vazio.');
    }
    if (inputPath.includes('\0')) {
      throw new WorkspaceGuardError('Caminho inválido.');
    }
    const resolved = path.resolve(this.root, inputPath);
    const relative = path.relative(this.root, resolved);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new WorkspaceGuardError('Acesso fora do workspace negado.');
    }

    // Block symlink escape by checking realpath when target exists.
    try {
      const real = await fs.realpath(resolved);
      const realRoot = await fs.realpath(this.root);
      const relReal = path.relative(realRoot, real);
      if (relReal.startsWith('..') || path.isAbsolute(relReal)) {
        throw new WorkspaceGuardError('Acesso fora do workspace via symlink negado.');
      }
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') {
        if (err instanceof WorkspaceGuardError) throw err;
        // If realpath fails for other reasons, be safe.
        throw new WorkspaceGuardError('Não foi possível validar o caminho.');
      }
      // For non-existent target (e.g. create), validate parent.
      const parent = path.dirname(resolved);
      const realParent = await fs.realpath(parent).catch((e: unknown) => {
        const c = (e as NodeJS.ErrnoException).code;
        if (c === 'ENOENT') return null;
        throw e;
      });
      if (realParent) {
        const realRoot = await fs.realpath(this.root);
        const relParent = path.relative(realRoot, realParent);
        if (relParent.startsWith('..') || path.isAbsolute(relParent)) {
          throw new WorkspaceGuardError('Acesso fora do workspace negado.');
        }
      }
    }

    return resolved;
  }

  async assertReadableFile(inputPath: string): Promise<string> {
    const resolved = await this.resolvePath(inputPath);
    const stat = await fs.lstat(resolved);
    if (stat.isSymbolicLink()) {
      // resolvePath already checked realpath; but refuse symlinked file itself
      const real = await fs.realpath(resolved);
      const realRoot = await fs.realpath(this.root);
      const relReal = path.relative(realRoot, real);
      if (relReal.startsWith('..') || path.isAbsolute(relReal)) {
        throw new WorkspaceGuardError('Acesso fora do workspace via symlink negado.');
      }
    }
    if (!stat.isFile()) {
      throw new WorkspaceGuardError('O caminho não é um arquivo regular.');
    }
    if (stat.size > this.maxFileBytes) {
      throw new WorkspaceGuardError(`Arquivo excede o limite de ${this.maxFileBytes} bytes.`);
    }
    return resolved;
  }

  async readTextFile(inputPath: string): Promise<{ path: string; content: string; size: number }> {
    const resolved = await this.assertReadableFile(inputPath);
    const buf = await fs.readFile(resolved);
    if (isBinaryBuffer(buf)) {
      throw new WorkspaceGuardError('Arquivo binário não suportado.');
    }
    return { path: resolved, content: buf.toString('utf8'), size: buf.byteLength };
  }
}

export function isBinaryBuffer(buf: Buffer): boolean {
  const sample = buf.subarray(0, Math.min(buf.length, 8192));
  for (let i = 0; i < sample.length; i++) {
    if (sample[i] === 0) return true;
  }
  return false;
}
