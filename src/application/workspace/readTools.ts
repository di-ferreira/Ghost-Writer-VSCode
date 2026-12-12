import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import { WorkspaceGuard } from '../security/workspaceGuard';

export interface FileEntry {
  readonly path: string; // workspace-relative
  readonly kind: 'file' | 'dir';
}

export interface ReadFileResult {
  readonly path: string;
  readonly content: string;
  readonly size: number;
}

export interface SearchHit {
  readonly path: string;
  readonly line: number;
  readonly text: string;
}

export class WorkspaceReadTools {
  constructor(private readonly guard: WorkspaceGuard) {}

  async listFiles(relativeDir = '.', limit = 200): Promise<FileEntry[]> {
    const root = this.guard.getWorkspaceRoot();
    const resolved = await this.guard.resolvePath(relativeDir);
    const out: FileEntry[] = [];
    await this.walk(resolved, root, out, limit);
    return out;
  }

  private async walk(current: string, root: string, out: FileEntry[], limit: number): Promise<void> {
    if (out.length >= limit) return;
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (out.length >= limit) return;
      if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'out') continue;
      const abs = path.join(current, entry.name);
      // validate each entry stays inside workspace (defense in depth)
      try {
        await this.guard.resolvePath(path.relative(root, abs));
      } catch {
        continue;
      }
      const rel = path.relative(root, abs).replace(/\\/g, '/');
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        out.push({ path: rel, kind: 'dir' });
        await this.walk(abs, root, out, limit);
      } else if (entry.isFile()) {
        out.push({ path: rel, kind: 'file' });
      }
    }
  }

  async readFile(relativePath: string): Promise<ReadFileResult> {
    const root = this.guard.getWorkspaceRoot();
    const result = await this.guard.readTextFile(relativePath);
    return { path: path.relative(root, result.path).replace(/\\/g, '/'), content: result.content, size: result.size };
  }


  async getProjectContext(maxFiles = 30): Promise<{ root: string; files: string[]; hasWriterAi: boolean }> {
    const files = (await this.listFiles('.', maxFiles)).map((e) => e.path);
    const hasWriterAi = files.some((f) => f.startsWith('.writer-ai/'));
    return { root: this.guard.getWorkspaceRoot(), files, hasWriterAi };
  }
  async searchFiles(query: string, relativeDir = '.', limit = 50): Promise<SearchHit[]> {
    if (!query.trim()) return [];
    const files = await this.listFiles(relativeDir, 500);
    const hits: SearchHit[] = [];
    for (const entry of files) {
      if (entry.kind !== 'file') continue;
      if (hits.length >= limit) break;
      if (!isProbablyTextFile(entry.path)) continue;
      let content: string;
      try {
        content = (await this.guard.readTextFile(entry.path)).content;
      } catch {
        continue;
      }
      const lines = content.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i] ?? '';
        if (line.toLowerCase().includes(query.toLowerCase())) {
          hits.push({ path: entry.path, line: i + 1, text: line.slice(0, 240) });
          if (hits.length >= limit) break;
        }
      }
    }
    return hits;
  }
}

function isProbablyTextFile(filePath: string): boolean {
  return /\.(md|txt|json|jsonc|ts|tsx|js|mjs|cjs|css|html|xml|yml|yaml|toml|gitignore|vscodeignore)$/i.test(filePath) || !path.extname(filePath);
}
