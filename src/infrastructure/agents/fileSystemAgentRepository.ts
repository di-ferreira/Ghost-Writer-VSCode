import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import type { AgentRepository } from '../../application/agents/agentRepository';
import { parseAgentMarkdown, serializeAgentMarkdown } from '../../application/agents/agentMarkdown';
import type { LiteraryAgent, LiteraryAgentScope } from '../../domain/agents/literaryAgent';

export interface FileSystemAgentRepositoryOptions {
  readonly projectRoot?: string; // workspace root; when absent, project scope unavailable
  readonly globalRoot: string;   // global storage root
}

export class FileSystemAgentRepository implements AgentRepository {
  constructor(private readonly options: FileSystemAgentRepositoryOptions) {}

  private dir(scope: LiteraryAgentScope): string {
    if (scope === 'global') return path.join(this.options.globalRoot, 'agents');
    if (!this.options.projectRoot) throw new Error('Projeto não aberto para agentes de projeto.');
    return path.join(this.options.projectRoot, '.writer-ai', 'agents');
  }

  private filePath(scope: LiteraryAgentScope, id: string): string {
    if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) {
      throw new Error('ID de agente inválido.');
    }
    return path.join(this.dir(scope), `${id}.md`);
  }

  async list(scope: LiteraryAgentScope): Promise<LiteraryAgent[]> {
    const dir = this.dir(scope);
    let entries: string[] = [];
    try {
      entries = (await fs.readdir(dir)).filter((f) => f.endsWith('.md'));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw err;
    }
    const agents: LiteraryAgent[] = [];
    for (const file of entries.sort()) {
      try {
        const content = await fs.readFile(path.join(dir, file), 'utf8');
        agents.push(parseAgentMarkdown(content));
      } catch {
        // ignora arquivo inválido (não quebra listagem)
      }
    }
    return agents;
  }

  async get(scope: LiteraryAgentScope, id: string): Promise<LiteraryAgent | null> {
    try {
      const content = await fs.readFile(this.filePath(scope, id), 'utf8');
      return parseAgentMarkdown(content);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw err;
    }
  }

  async save(agent: LiteraryAgent): Promise<void> {
    const file = this.filePath(agent.scope, agent.id);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, serializeAgentMarkdown(agent), 'utf8');
  }

  async remove(scope: LiteraryAgentScope, id: string): Promise<void> {
    try {
      await fs.unlink(this.filePath(scope, id));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return;
      throw err;
    }
  }
}
