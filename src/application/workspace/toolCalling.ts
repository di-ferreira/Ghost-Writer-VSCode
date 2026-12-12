import { z } from 'zod';
import type { ToolCall } from '../../domain/providers/types';

export interface ToolExecutionResult {
  readonly toolCallId: string;
  readonly name: string;
  readonly ok: boolean;
  readonly content: string;
}

const emptyObj = z.object({}).strict();

export const toolArgSchemas = {
  list_files: z.object({ dir: z.string().optional(), limit: z.number().int().min(1).max(500).optional() }).strict(),
  read_file: z.object({ path: z.string().min(1) }).strict(),
  search_files: z.object({ query: z.string().min(1), dir: z.string().optional(), limit: z.number().int().min(1).max(200).optional() }).strict(),
  get_active_file: emptyObj,
  get_selection: emptyObj,
  get_project_context: emptyObj,
  create_file: z.object({ path: z.string().min(1), content: z.string() }).strict(),
  edit_file: z.object({ path: z.string().min(1), content: z.string() }).strict(),
  rename_file: z.object({ fromPath: z.string().min(1), toPath: z.string().min(1) }).strict(),
} as const;

export type ToolName = keyof typeof toolArgSchemas;

export function isToolName(name: string): name is ToolName {
  return Object.prototype.hasOwnProperty.call(toolArgSchemas, name);
}

export function parseToolArgs(name: ToolName, args: unknown): unknown {
  return toolArgSchemas[name].parse(args);
}

export function validateToolCall(call: ToolCall, allowed: readonly ToolName[]): { ok: true; name: ToolName; args: unknown } | { ok: false; error: string } {
  if (!isToolName(call.name)) return { ok: false, error: `Ferramenta desconhecida: ${call.name}` };
  if (!allowed.includes(call.name)) return { ok: false, error: `Ferramenta não permitida: ${call.name}` };
  let parsedArgs: unknown;
  try {
    parsedArgs = JSON.parse(call.argumentsJson || '{}');
  } catch {
    return { ok: false, error: 'Argumentos JSON inválidos.' };
  }
  try {
    const args = parseToolArgs(call.name, parsedArgs);
    return { ok: true, name: call.name, args };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Argumentos inválidos.' };
  }
}

export async function executeToolCalls(
  calls: readonly ToolCall[],
  allowed: readonly ToolName[],
  exec: (name: ToolName, args: unknown) => Promise<unknown>,
): Promise<ToolExecutionResult[]> {
  const results: ToolExecutionResult[] = [];
  for (const call of calls) {
    const v = validateToolCall(call, allowed);
    if (!v.ok) {
      results.push({ toolCallId: call.id, name: call.name, ok: false, content: JSON.stringify({ error: v.error }) });
      continue;
    }
    try {
      const value = await exec(v.name, v.args);
      results.push({ toolCallId: call.id, name: call.name, ok: true, content: JSON.stringify(value) });
    } catch (err) {
      results.push({ toolCallId: call.id, name: call.name, ok: false, content: JSON.stringify({ error: err instanceof Error ? err.message : 'Erro' }) });
    }
  }
  return results;
}

export interface ToolLoopMessage {
  readonly role: 'assistant' | 'tool';
  readonly content: string;
  readonly toolCallId?: string;
  readonly toolCalls?: readonly ToolCall[];
}

export interface ToolLoopResult {
  readonly messages: readonly ToolLoopMessage[];
  readonly steps: number;
}

export async function runToolLoop(params: {
  readonly initialToolCalls: readonly ToolCall[];
  readonly allowed: readonly ToolName[];
  readonly exec: (name: ToolName, args: unknown) => Promise<unknown>;
  readonly maxSteps?: number;
  readonly nextToolCalls: (toolResults: readonly ToolExecutionResult[]) => Promise<readonly ToolCall[]>;
}): Promise<ToolLoopResult> {
  const maxSteps = params.maxSteps ?? 4;
  const messages: ToolLoopMessage[] = [];
  let toolCalls = params.initialToolCalls;
  let steps = 0;
  while (toolCalls.length > 0 && steps < maxSteps) {
    steps++;
    const results = await executeToolCalls(toolCalls, params.allowed, params.exec);
    for (const r of results) {
      messages.push({ role: 'tool', toolCallId: r.toolCallId, content: r.content });
    }
    toolCalls = await params.nextToolCalls(results);
    if (toolCalls.length > 0) {
      messages.push({ role: 'assistant', content: '', toolCalls });
    }
  }
  return { messages, steps };
}