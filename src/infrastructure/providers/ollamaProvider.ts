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
 * Configuração do adaptador Ollama.
 *
 * Ollama não usa autenticação por chave de API; `baseUrl` aponta para a
 * raiz do servidor (ex.: http://127.0.0.1:11434). `fetchFn` permite injetar
 * uma implementação de fetch nos testes unitários.
 */
export interface OllamaProviderConfig {
  readonly id: string;
  readonly name: string;
  /** URL base da API (ex.: http://127.0.0.1:11434). */
  readonly baseUrl: string;
  readonly timeoutMs?: number;
  readonly fetchFn?: typeof fetch;
}

/** Entry de modelo na resposta de GET /api/tags. */
interface RemoteModel {
  name: string;
  model?: string;
  details?: unknown;
}

/** Shape da mensagem de uma resposta de chat do Ollama. */
interface RemoteMessage {
  content?: string;
  thinking?: string;
  reasoning?: string;
}

/** Linha de stream NDJSON do Ollama (uma JSON object por linha). */
interface NdjsonLine {
  message?: RemoteMessage;
  done?: boolean;
  prompt_eval_count?: number;
  eval_count?: number;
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

/** Constrói erro HTTP sem vazar headers nem o corpo completo. */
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
 * Converte os contadores de uso do Ollama em `TokenUsage` do domínio.
 * `prompt_eval_count` = input; `eval_count` = output.
 */
function toTokenUsage(line: NdjsonLine): TokenUsage {
  return {
    inputTokens: line.prompt_eval_count,
    outputTokens: line.eval_count,
  };
}

/**
 * Analisa o corpo de um stream NDJSON do Ollama (um JSON object por linha) e
 * produz chunks do domínio. Linhas vazias ou malformadas são ignoradas. Ao
 * receber `done: true`, emite o chunk de uso (quando presente) seguido de
 * `{ type: 'done' }` e termina.
 */
async function* parseNdjsonChunks(text: string): AsyncGenerator<ChatChunk> {
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }
    let parsed: NdjsonLine | undefined;
    try {
      parsed = JSON.parse(line);
    } catch {
      continue; // ignore linha incompleta/malformada
    }
    if (parsed === null || typeof parsed !== 'object') {
      continue;
    }
    const message = parsed.message;
    if (message !== undefined && typeof message === 'object') {
      const content = message.content;
      if (typeof content === 'string' && content.length > 0) {
        yield { type: 'text', text: content };
        continue;
      }
      const reasoning = message.thinking ?? message.reasoning;
      if (typeof reasoning === 'string' && reasoning.length > 0) {
        yield { type: 'reasoning', text: reasoning };
        continue;
      }
    }
    if (parsed.done === true) {
      if (parsed.prompt_eval_count !== undefined || parsed.eval_count !== undefined) {
        yield { type: 'usage', usage: toTokenUsage(parsed) };
      }
      yield { type: 'done' };
      return;
    }
  }
  // Stream terminou sem linha `done`: ainda assim emite `done` para o contrato.
  yield { type: 'done' };
}

export class OllamaProvider implements AIProvider {
  readonly id: string;
  readonly kind: ProviderKind;
  readonly name: string;

  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;

  constructor(config: OllamaProviderConfig) {
    this.id = config.id;
    this.kind = 'ollama';
    this.name = config.name;
    this.baseUrl = normalizeBaseUrl(config.baseUrl);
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
   * HTTP (corpo truncado) em caso de status não 2xx.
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
   * Verifica a conexão fazendo GET /api/tags. O resultado nunca expõe
   * credenciais; em erro, a mensagem é genérica e não sensível.
   */
  async validateConnection(signal?: AbortSignal): Promise<ConnectionResult> {
    const start = performance.now();
    try {
      const data = await retryAsync(
        () => this.fetchJson('/api/tags', { method: 'GET' }, signal),
        { ...GET_RETRY_OPTIONS, signal },
      );
      const models = (data as { models?: unknown[] } | undefined)?.models;
      const modelsFound = Array.isArray(models) ? models.length : 0;
      return {
        ok: true,
        latencyMs: Math.round(performance.now() - start),
        message: `Conexão ok (${modelsFound} modelos)`,
        modelsFound,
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
      () => this.fetchJson('/api/tags', { method: 'GET' }, signal),
      { ...GET_RETRY_OPTIONS, signal },
    );
    const models = (data as { models?: unknown[] } | undefined)?.models;
    if (!Array.isArray(models)) {
      return [];
    }
    return models
      .filter(
        (item): item is RemoteModel =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as Record<string, unknown>).name === 'string',
      )
      .map((model) => ({
        ref: { providerId: this.id, modelId: model.name },
        displayName: model.name,
        contextLength: null,
        maxOutput: null,
        capabilities: this.capabilities(),
      }));
  }

  /** Completa sem streaming (stream: false). */
  async complete(
    request: CompletionRequest,
    signal?: AbortSignal,
  ): Promise<CompletionResult> {
    const data = await this.fetchJson('/api/chat', {
      method: 'POST',
      headers: this.jsonHeaders(),
      body: JSON.stringify(this.completeBody(request)),
    }, signal);
    const parsed = data as {
      message?: { content?: string };
      prompt_eval_count?: number;
      eval_count?: number;
    } | undefined;
    const message = parsed?.message;
    return {
      text: typeof message?.content === 'string' ? message.content : '',
      usage: {
        inputTokens: parsed?.prompt_eval_count,
        outputTokens: parsed?.eval_count,
      },
    };
  }

  /**
   * Chat com streaming (stream: true). O Ollama emite NDJSON (um JSON object
   * por linha) — não SSE —; o parse é feito sem bibliotecas externas e emite
   * chunks do domínio.
   */
  async *chat(
    request: ChatRequest,
    signal?: AbortSignal,
  ): AsyncIterable<ChatChunk> {
    const combined = combineSignals(signal, this.timeoutMs);
    const response = await this.fetchFn(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: this.jsonHeaders(),
      body: JSON.stringify(this.chatBody(request, true)),
      signal: combined,
    });
    if (!response.ok) {
      throw await buildHttpError(response);
    }
    const text = await response.text();
    yield* parseNdjsonChunks(text);
  }

  /** Corpo do request de chat. `stream` controla o modo de resposta. */
  private chatBody(request: ChatRequest, stream: boolean): Record<string, unknown> {
    const body: Record<string, unknown> = {
      model: request.model.modelId,
      messages: request.messages.map((m) => ({ role: m.role, content: m.content })),
      stream,
    };
    const options = this.buildOptions(request.temperature, request.maxOutputTokens);
    if (options !== undefined) {
      body.options = options;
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
    const options = this.buildOptions(request.temperature, request.maxOutputTokens);
    if (options !== undefined) {
      body.options = options;
    }
    return body;
  }

  /**
   * Ollama recebe parâmetros de geração em `options`; incluímos o objeto só
   * quando pelo menos um parâmetro está definido (`temperature`,
   * `num_predict` — equivalente de `maxOutputTokens`).
   */
  private buildOptions(
    temperature: number | undefined,
    maxOutputTokens: number | undefined,
  ): Record<string, unknown> | undefined {
    const options: Record<string, unknown> = {};
    if (temperature !== undefined) {
      options.temperature = temperature;
    }
    if (maxOutputTokens !== undefined) {
      options.num_predict = maxOutputTokens;
    }
    return Object.keys(options).length > 0 ? options : undefined;
  }

  /** Headers comuns: apenas JSON (Ollama não usa autenticação). */
  private jsonHeaders(): Record<string, string> {
    return { 'Content-Type': 'application/json' };
  }
}
