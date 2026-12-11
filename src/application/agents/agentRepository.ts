import type { LiteraryAgent, LiteraryAgentScope } from '../../domain/agents/literaryAgent';

export interface AgentRepository {
  list(scope: LiteraryAgentScope): Promise<LiteraryAgent[]>;
  get(scope: LiteraryAgentScope, id: string): Promise<LiteraryAgent | null>;
  save(agent: LiteraryAgent): Promise<void>;
  remove(scope: LiteraryAgentScope, id: string): Promise<void>;
}
