export type ProviderKind = 'lmstudio' | 'ollama' | 'openai' | 'openai-compatible';

export interface ModelRef {
  readonly providerId: string;
  readonly modelId: string;
}

export interface ProviderCapabilities {
  readonly chat: boolean;
  readonly streaming: boolean;
  readonly tools: boolean;
  /** null quando o modelo não expõe infill/FIM. */
  readonly fim: 'suffix' | 'native' | null;
  readonly structuredJson: 'native' | 'prompted' | null;
  readonly vision: boolean;
  readonly embeddings: boolean;
}

export interface ModelInfo {
  readonly ref: ModelRef;
  readonly displayName: string;
  readonly contextLength: number | null;
  readonly maxOutput: number | null;
  readonly capabilities: ProviderCapabilities;
}

export type ChatRole = 'system' | 'user' | 'assistant' | 'tool';

export interface ToolCall {
  readonly id: string;
  readonly name: string;
  readonly argumentsJson: string;
}

export interface ChatMessage {
  readonly role: ChatRole;
  readonly content: string;
  readonly toolCallId?: string;
  readonly toolCalls?: readonly ToolCall[];
}

export interface ToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Record<string, unknown>;
}

export interface ChatRequest {
  readonly model: ModelRef;
  readonly messages: readonly ChatMessage[];
  readonly tools?: readonly ToolDefinition[];
  readonly temperature?: number;
  readonly maxOutputTokens?: number;
  readonly responseFormat?: 'text' | 'json';
}

export interface TokenUsage {
  readonly inputTokens?: number;
  readonly outputTokens?: number;
}

export interface ChatChunk {
  readonly type: 'text' | 'reasoning' | 'tool-call' | 'usage' | 'done';
  readonly text?: string;
  readonly toolCall?: ToolCall;
  readonly usage?: TokenUsage;
}

export interface CompletionRequest {
  readonly model: ModelRef;
  readonly prompt: string;
  readonly maxOutputTokens?: number;
  readonly temperature?: number;
}

export interface CompletionResult {
  readonly text: string;
  readonly usage?: TokenUsage;
}

export interface InfillRequest {
  readonly model: ModelRef;
  readonly prefix: string;
  readonly suffix: string;
  readonly maxOutputTokens?: number;
  readonly temperature?: number;
}

export interface InfillResult {
  readonly text: string;
  readonly usage?: TokenUsage;
}

export interface EmbedRequest {
  readonly model: ModelRef;
  readonly input: readonly string[];
}

export interface EmbedResult {
  readonly vectors: readonly (readonly number[])[];
}

export interface ConnectionResult {
  readonly ok: boolean;
  readonly latencyMs: number;
  readonly message: string;
  readonly modelsFound?: number;
}
