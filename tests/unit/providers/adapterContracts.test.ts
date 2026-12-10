import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ChatChunk, ChatRequest } from '../../../src/domain/providers/types';
import {
  OpenAiCompatibleProvider,
  OllamaProvider,
} from '../../../src/infrastructure/providers';

const FIXTURES_DIR = join(__dirname, '../../fixtures/providers');

/** Carrega um fixture de disco (sem rede, sem dependência de runtime). */
function loadFixture(fileName: string): string {
  return readFileSync(join(FIXTURES_DIR, fileName), 'utf8');
}

const OPENAI_BASE_URL = 'http://127.0.0.1:8080/v1';
const OLLAMA_BASE_URL = 'http://127.0.0.1:11434';

const OPENAI_MODEL_REF = { providerId: 'llama-swap', modelId: 'llama3.1:8b' };
const OLLAMA_MODEL_REF = { providerId: 'ollama', modelId: 'llama3.1:8b' };

const CAPABILITIES = {
  chat: true,
  streaming: true,
  tools: false,
  fim: null,
  structuredJson: 'prompted' as const,
  vision: false,
  embeddings: false,
};

function makeOpenAiProvider(fetchFn: typeof fetch) {
  return new OpenAiCompatibleProvider({
    id: 'llama-swap',
    name: 'llama-swap',
    baseUrl: OPENAI_BASE_URL,
    apiKey: 'secret-key',
    fetchFn,
  });
}

function makeOllamaProvider(fetchFn: typeof fetch) {
  return new OllamaProvider({
    id: 'ollama',
    name: 'Ollama',
    baseUrl: OLLAMA_BASE_URL,
    fetchFn,
  });
}

function okJson(payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Mock de fetch para provedor OpenAI-compatível: `/models` responde com o
 * fixture JSON de modelos e `/chat/completions` com o fixture SSE.
 */
function openAiFetchFn(modelsFixture: string, sseFixture: string) {
  return async (url: string | URL | Request): Promise<Response> => {
    const pathname = new URL(String(url)).pathname;
    if (pathname.endsWith('/models')) {
      return okJson(JSON.parse(modelsFixture));
    }
    if (pathname.endsWith('/chat/completions')) {
      return new Response(sseFixture, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      });
    }
    throw new Error(`fetchFn (openai): URL inesperada: ${url}`);
  };
}

/**
 * Mock de fetch para Ollama: `/api/tags` responde com o fixture JSON de tags
 * e `/api/chat` com o fixture NDJSON.
 */
function ollamaFetchFn(tagsFixture: string, ndjsonFixture: string) {
  return async (url: string | URL | Request): Promise<Response> => {
    const pathname = new URL(String(url)).pathname;
    if (pathname === '/api/tags') {
      return okJson(JSON.parse(tagsFixture));
    }
    if (pathname === '/api/chat') {
      return new Response(ndjsonFixture, {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    throw new Error(`fetchFn (ollama): URL inesperada: ${url}`);
  };
}

/** Itera o stream de chat do provedor e coleta todos os chunks. */
async function collectChunks(
  provider: { chat: (request: ChatRequest) => AsyncIterable<ChatChunk> },
  request: ChatRequest,
): Promise<ChatChunk[]> {
  const chunks: ChatChunk[] = [];
  for await (const chunk of provider.chat(request)) {
    chunks.push(chunk);
  }
  return chunks;
}

/** Sequência de chunks esperada do stream de chat dos dois providers. */
const EXPECTED_CHAT_CHUNKS: ChatChunk[] = [
  { type: 'text', text: 'Olá,' },
  { type: 'reasoning', text: 'Pensando na saudação...' },
  { type: 'text', text: ' mundo' },
  { type: 'usage', usage: { inputTokens: 12, outputTokens: 8 } },
  { type: 'done' },
];

describe('adapter contracts', () => {
  it('OpenAiCompatibleProvider.listModels mapeia o fixture para ModelInfo', async () => {
    const provider = makeOpenAiProvider(
      openAiFetchFn(loadFixture('openai-models.json'), loadFixture('openai-chat-stream.sse')),
    );

    const models = await provider.listModels();

    expect(models).toEqual([
      {
        ref: { providerId: 'llama-swap', modelId: 'llama3.1:8b' },
        displayName: 'Llama 3.1 8B',
        contextLength: 131072,
        maxOutput: 8192,
        capabilities: CAPABILITIES,
      },
      {
        ref: { providerId: 'llama-swap', modelId: 'mistral:7b' },
        displayName: 'Mistral 7B',
        contextLength: 32768,
        maxOutput: 4096,
        capabilities: CAPABILITIES,
      },
      {
        ref: { providerId: 'llama-swap', modelId: 'gpt2' },
        displayName: 'gpt2',
        contextLength: null,
        maxOutput: null,
        capabilities: CAPABILITIES,
      },
    ]);
  });

  it('OpenAiCompatibleProvider.chat consome o stream SSE e emite chunks do domínio', async () => {
    const provider = makeOpenAiProvider(
      openAiFetchFn(loadFixture('openai-models.json'), loadFixture('openai-chat-stream.sse')),
    );

    const chunks = await collectChunks(provider, {
      model: OPENAI_MODEL_REF,
      messages: [{ role: 'user', content: 'Olá' }],
    });

    expect(chunks).toEqual(EXPECTED_CHAT_CHUNKS);
  });

  it('OllamaProvider.listModels mapeia o fixture para ModelInfo', async () => {
    const provider = makeOllamaProvider(
      ollamaFetchFn(loadFixture('ollama-tags.json'), loadFixture('ollama-chat-stream.ndjson')),
    );

    const models = await provider.listModels();

    expect(models).toEqual([
      {
        ref: { providerId: 'ollama', modelId: 'llama3.1:8b' },
        displayName: 'llama3.1:8b',
        contextLength: null,
        maxOutput: null,
        capabilities: CAPABILITIES,
      },
      {
        ref: { providerId: 'ollama', modelId: 'mistral:7b' },
        displayName: 'mistral:7b',
        contextLength: null,
        maxOutput: null,
        capabilities: CAPABILITIES,
      },
    ]);
  });

  it('OllamaProvider.chat consome o stream NDJSON e emite chunks do domínio', async () => {
    const provider = makeOllamaProvider(
      ollamaFetchFn(loadFixture('ollama-tags.json'), loadFixture('ollama-chat-stream.ndjson')),
    );

    const chunks = await collectChunks(provider, {
      model: OLLAMA_MODEL_REF,
      messages: [{ role: 'user', content: 'Olá' }],
    });

    expect(chunks).toEqual(EXPECTED_CHAT_CHUNKS);
  });
});
