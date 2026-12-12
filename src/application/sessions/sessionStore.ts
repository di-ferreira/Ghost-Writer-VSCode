export interface ChatSessionMessage {
  readonly role: 'user' | 'assistant' | 'system';
  readonly content: string;
  readonly ts: string;
}

export interface ChatSession {
  readonly id: string;
  readonly title: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly messages: readonly ChatSessionMessage[];
}

export function createSession(input: { id: string; title: string; now?: Date }): ChatSession {
  const ts = (input.now ?? new Date()).toISOString();
  return { id: input.id, title: input.title.trim() || 'Sessão', createdAt: ts, updatedAt: ts, messages: [] };
}

export function appendSessionMessage(session: ChatSession, msg: Omit<ChatSessionMessage, 'ts'>, now?: Date): ChatSession {
  const ts = (now ?? new Date()).toISOString();
  return { ...session, updatedAt: ts, messages: [...session.messages, { ...msg, ts }] };
}

export function pruneSessions(sessions: readonly ChatSession[], maxSessions: number): ChatSession[] {
  return [...sessions]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, Math.max(0, maxSessions));
}
