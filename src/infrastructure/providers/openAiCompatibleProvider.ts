import type {
  ChatChunk,
  ChatRequest,
  CompletionRequest,
  CompletionResult,
  ConnectionResult,
  ModelInfo,
  ProviderCapabilities,
  ProviderKind,
  TokenUsage,
} from '../../domain/providers/types';
import type { AIProvider } from '../../domain/providers/aiProvider';
import { redactSensitiveText } from '../../application/logging/redact';
import { retryAsync } from './retry';

/**
 * Configuração do adaptador OpenAI-compatible (base do llama-swap).
 * `fetchFn` permite injetar uma implementação de fetch nos testes unitários.
 */
export interface OpenAiCompatibleProviderConfig {
  readonly id: string;
  readonly name: string;
  /** URL base da API, incluindo o prefixo de versão (ex.: http://127.0.0.1:8080/v1). */
  readonly baseUrl: string;
  readonly apiKey?: string;
  readonly kind?: ProviderKind;
  readonly timeoutMs?: number;
  readonly fetchFn?: typeof fetch;
}

/** Entry de modelo na resposta de GET /models de uma API OpenAI-compatible. */
interface RemoteModel {
  id: string;
  name?: string;
  context_length?: number;
  context_window?: number;
  max_output?: number;
}

/** Shape do campo `usage` de uma resposta de chat completion. */
interface RemoteUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
}

const DEFAULT_TIMEOUT_MS = 60_000;
const MAX_ERROR_BODY_CHARS = 200;

/** Opções fixas de retry para operações GET idempotentes (listagem de modelos). */
const GET_RETRY_OPTIONS = {
  attempts: 3,
  delayMs: 100,
};

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '');
}

/** Combina o signal do chamador com um timeout local (aborta em qualquer um). */
function combineSignals(signal: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  if (signal === undefined) {
    return AbortSignal.timeout(timeoutMs);
  }
  return AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]);
}

/**
 * Extrai a lista de modelos da resposta GET /models. A API OpenAI-compatible
 * envolve os modelos em `{ data: [...] }`, mas alguns servidores retornam o
 * array diretamente; os dois formatos são suportados.
 */
function extractModelList(data: unknown): unknown[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (typeof data === 'object' && data !== null) {
    const wrapped = (data as { data?: unknown[] }).data;
    if (Array.isArray(wrapped)) {
      return wrapped;
    }
  }
  return [];
}

function toTokenUsage(usage: RemoteUsage | undefined): TokenUsage {
  if (usage === undefined) {
    return {};
  }
  return {
    inputTokens: usage.prompt_tokens,
    outputTokens: usage.completion_tokens,
  };
}

/** Constrói erro HTTP sem vazar o header Authorization nem o corpo completo. */
async function buildHttpError(response: Response): Promise<Error> {
  let body = '';
  try {
    body = await response.text();
  } catch {
    body = '';
  }
  const redactedBody = redactSensitiveText(body);
  const safeBody = redactedBody.slice(0, MAX_ERROR_BODY_CHARS);
  return new Error(`HTTP ${response.status} ${response.statusText} ${safeBody}`.trim());
}

/**
 * Analisa o corpo de uma resposta SSE (`text/event-stream`) e produz chunks
 * do domínio. A linha `data: [DONE]` termina o stream; linhas malformadas ou
 * incompletas são ignoradas. O chunk `{ type: 'done' }` é sempre emitido no
 * fim (tanto ao receber `[DONE]` quanto ao fim do texto).
 */
async function* parseSseChunks(text: string): AsyncGenerator<ChatChunk> {
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line.startsWith('data:')) {
      continue;
    }
    const payload = line.slice(5).trim();
    if (payload === '[DONE]') {
      yield { type: 'done' };
      return;
    }
    let parsed: { delta?: unknown; usage?: RemoteUsage } | undefined;
    try {
      parsed = JSON.parse(payload);
    } catch {
      continue; // ignore payload incompleto/malformado
    }
    if (parsed === null || parsed === undefined) {
      continue;
    }
    const choice = (parsed as { choices?: { delta?: unknown }[] } | undefined)?.choices?.[0];
    const delta = (choice as { delta?: unknown } | undefined)?.delta;
    if (typeof delta === 'object' && delta !== null) {
      const d = delta as {
        content?: string;
        reasoning_content?: string;
        reasoning?: string;
        tool_calls?: unknown[];
      };
      const content = d.content;
      if (typeof content === 'string' && content.length > 0) {
        yield { type: 'text', text: content };
        continue;
      }
      const reasoning = d.reasoning_content ?? d.reasoning;
      if (typeof reasoning === 'string' && reasoning.length > 0) {
        yield { type: 'reasoning', text: reasoning };
        continue;
      }
      const toolCalls = d.tool_calls;
      if (Array.isArray(toolCalls)) {
        for (const tc of toolCalls) {
          if (typeof tc === 'object' && tc !== null) {
            const t = tc as { id?: string; name?: string; arguments?: string };
            // Best-effort: emite só quando os três campos estão completos.
            if (
              typeof t.id === 'string' &&
              typeof t.name === 'string' &&
              typeof t.arguments === 'string'
            ) {
              yield {
                type: 'tool-call',
                toolCall: { id: t.id, name: t.name, argumentsJson: t.arguments },
              };
            }
          }
        }
        continue;
      }
    }
    if (parsed.usage !== undefined) {
      yield { type: 'usage', usage: toTokenUsage(parsed.usage) };
    }
  }
  yield { type: 'done' };
}

export class OpenAiCompatibleProvider implements AIProvider {
  readonly id: string;
  readonly kind: ProviderKind;
  readonly name: string;

  private readonly baseUrl: string;
  private readonly apiKey: string | undefined;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;

  constructor(config: OpenAiCompatibleProviderConfig) {
    this.id = config.id;
    this.kind = config.kind ?? 'openai-compatible';
    this.name = config.name;
    this.baseUrl = normalizeBaseUrl(config.baseUrl);
    this.apiKey = config.apiKey;
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchFn = config.fetchFn ?? fetch;
  }

  /** Capacidades conservadoras e iguais para todos os modelos. */
  capabilities(): ProviderCapabilities {
    return {
      chat: true,
      streaming: true,
      tools: false,
      fim: null,
      structuredJson: 'prompted',
      vision: false,
      embeddings: false,
    };
  }

  /**
   * Executa uma requisição HTTP e devolve o corpo como JSON, lançando erro
   * HTTP (corpo truncado, sem Authorization) em caso de status não 2xx.
   */
  private async fetchJson(
    path: string,
    init: RequestInit,
    signal?: AbortSignal,
  ): Promise<unknown> {
    const combined = combineSignals(signal, this.timeoutMs);
    const response = await this.fetchFn(`${this.baseUrl}${path}`, {
      ...init,
      signal: combined,
    });
    if (!response.ok) {
      throw await buildHttpError(response);
    }
    return response.json();
  }

  /**
   * Verifica a conexão fazendo GET /models. O resultado nunca expõe a chave
   * da API; em erro, a mensagem é genérica e não sensível.
   */
  async validateConnection(signal?: AbortSignal): Promise<ConnectionResult> {
    const start = performance.now();
    try {
      const data = await retryAsync(
        () => this.fetchJson('/models', { method: 'GET' }, signal),
        { ...GET_RETRY_OPTIONS, signal },
      );
      const models = extractModelList(data);
      return {
        ok: true,
        latencyMs: Math.round(performance.now() - start),
        message: `Conexão ok (${models.length} modelos)`,
        modelsFound: models.length,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        ok: false,
        latencyMs: Math.round(performance.now() - start),
        message: `Falha na conexão: ${message}`,
      };
    }
  }

  /** Lista os modelos disponíveis, mapeando para o contrato do domínio. */
  async listModels(signal?: AbortSignal): Promise<ModelInfo[]> {
    const data = await retryAsync(
      () => this.fetchJson('/models', { method: 'GET' }, signal),
      { ...GET_RETRY_OPTIONS, signal },
    );
    const models = extractModelList(data);
    return models
      .filter((item): item is RemoteModel =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Record<string, unknown>).id === 'string',
      )
      .map((model) => ({
        ref: { providerId: this.id, modelId: model.id },
        displayName: model.name ?? model.id,
        contextLength: model.context_length ?? model.context_window ?? null,
        maxOutput: model.max_output ?? null,
        capabilities: this.capabilities(),
      }));
  }

  /** Completa sem streaming (stream: false). */
  async complete(
    request: CompletionRequest,
    signal?: AbortSignal,
  ): Promise<CompletionResult> {
    const data = await this.fetchJson('/chat/completions', {
      method: 'POST',
      headers: this.jsonHeaders(),
      body: JSON.stringify(this.completeBody(request)),
    }, signal);
    const choice = (data as { choices?: unknown[] })?.choices?.[0];
    const message = (choice as { message?: { content?: string } } | undefined)
      ?.message;
    return {
      text: typeof message?.content === 'string' ? message.content : '',
      usage: toTokenUsage(
        (data as { usage?: RemoteUsage } | undefined)?.usage,
      ),
    };
  }

  /**
   * Chat com streaming (stream: true). Faz o parse do stream SSE
   * (`data: ...`) sem bibliotecas externas e emite chunks do domínio.
   */
  async *chat(
    request: ChatRequest,
    signal?: AbortSignal,
  ): AsyncIterable<ChatChunk> {
    const combined = combineSignals(signal, this.timeoutMs);
    const response = await this.fetchFn(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: this.jsonHeaders(),
      body: JSON.stringify(this.chatBody(request, true)),
      signal: combined,
    });
    if (!response.ok) {
      throw await buildHttpError(response);
    }
    const text = await response.text();
    yield* parseSseChunks(text);
  }

  /** Corpo do request de chat. `stream` controla o modo de resposta. */
  private chatBody(request: ChatRequest, stream: boolean): Record<string, unknown> {
    const body: Record<string, unknown> = {
      model: request.model.modelId,
      messages: request.messages.map((m) => ({ role: m.role, content: m.content })),
      stream,
    };
    if (request.temperature !== undefined) {
      body.temperature = request.temperature;
    }
    if (request.maxOutputTokens !== undefined) {
      body.max_tokens = request.maxOutputTokens;
    }
    return body;
  }

  /** Corpo do request de completion (prompt mapeado como mensagem user). */
  private completeBody(request: CompletionRequest): Record<string, unknown> {
    const body: Record<string, unknown> = {
      model: request.model.modelId,
      messages: [{ role: 'user', content: request.prompt }],
      stream: false,
    };
    if (request.temperature !== undefined) {
      body.temperature = request.temperature;
    }
    if (request.maxOutputTokens !== undefined) {
      body.max_tokens = request.maxOutputTokens;
    }
    return body;
  }

  /** Headers comuns: JSON e autenticação Bearer (quando presente). */
  private jsonHeaders(): Record<string, string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.apiKey !== undefined) {
      headers.Authorization = `Bearer ${this.apiKey}`;
    }
    return headers;
  }
}
