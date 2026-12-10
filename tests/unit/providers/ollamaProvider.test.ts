import { describe, expect, it } from 'vitest';
import type { ChatChunk } from '../../../src/domain/providers/types';
import { OllamaProvider } from '../../../src/infrastructure/providers';

const BASE_URL = 'http://127.0.0.1:11434';

function makeProvider(fetchFn: typeof fetch, overrides?: Record<string, unknown>) {
  return new OllamaProvider({
    id: 'ollama',
    name: 'Ollama',
    baseUrl: BASE_URL,
    fetchFn,
    ...overrides,
  });
}

function okJson(payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function ndjsonResponse(body: string): Response {
  return new Response(body, {
    status: 200,
    headers: { 'Content-Type': 'application/x-ndjson' },
  });
}

const modelRef = { providerId: 'ollama', modelId: 'llama3.1:8b' };

describe('OllamaProvider', () => {
  it('instancia com kind ollama e id/name da configuração', () => {
    const provider = makeProvider(async () => okJson({}));

    expect(provider.kind).toBe('ollama');
    expect(provider.id).toBe('ollama');
    expect(provider.name).toBe('Ollama');
  });

  it('validateConnection: sucesso retorna ok, latência e modelsFound', async () => {
    const fetchFn = async () => okJson({ models: [{ name: 'm1' }, { name: 'm2' }] });
    const provider = makeProvider(fetchFn);

    const result = await provider.validateConnection();

    expect(result.ok).toBe(true);
    expect(result.modelsFound).toBe(2);
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
    expect(result.message).toContain('2 modelos');
  });

  it('validateConnection: HTTP 500 retorna ok=false com mensagem não sensível', async () => {
    const fetchFn = async () => new Response('internal server error', { status: 500 });
    const provider = makeProvider(fetchFn);

    const result = await provider.validateConnection();

    expect(result.ok).toBe(false);
    expect(result.message).toContain('Falha na conexão');
    expect(result.modelsFound).toBeUndefined();
  });

  it('validateConnection: HTTP 500 com segredo no body redige o body', async () => {
    const fetchFn = async () =>
      new Response('{"error":"bad key sk-ABCDEF1234567890","authorization":"Bearer topsecret"}', {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    const provider = makeProvider(fetchFn);

    const result = await provider.validateConnection();

    expect(result.ok).toBe(false);
    expect(result.message).not.toContain('sk-ABCDEF1234567890');
    expect(result.message).not.toContain('topsecret');
    expect(result.message).toContain('[REDACTED]');
  });

  it('listModels: mapeia os nomes dos modelos em ModelInfo', async () => {
    const fetchFn = async () =>
      okJson({
        models: [
          { name: 'llama3.1:8b', model: 'llama3.1:8b' },
          { name: 'mistral:7b', model: 'mistral:7b' },
          { name: undefined },
        ],
      });
    const provider = makeProvider(fetchFn);

    const models = await provider.listModels();

    expect(models).toHaveLength(2);
    expect(models[0]).toEqual({
      ref: { providerId: 'ollama', modelId: 'llama3.1:8b' },
      displayName: 'llama3.1:8b',
      contextLength: null,
      maxOutput: null,
      capabilities: {
        chat: true,
        streaming: true,
        tools: false,
        fim: null,
        structuredJson: 'prompted',
        vision: false,
        embeddings: false,
      },
    });
    expect(models[1]!.ref).toEqual({ providerId: 'ollama', modelId: 'mistral:7b' });
    expect(models[1]!.displayName).toBe('mistral:7b');
  });

  it('complete: non-stream retorna text e usage mapeados', async () => {
    const fetchFn = async () =>
      okJson({
        message: { content: 'Olá, mundo' },
        prompt_eval_count: 10,
        eval_count: 5,
      });
    const provider = makeProvider(fetchFn);

    const result = await provider.complete({
      model: modelRef,
      prompt: 'Escreva uma saudação',
    });

    expect(result.text).toBe('Olá, mundo');
    expect(result.usage).toEqual({ inputTokens: 10, outputTokens: 5 });
  });

  it('chat: stream NDJSON emite text, usage e done', async () => {
    const fetchFn = async () =>
      ndjsonResponse(
        [
          '{"message":{"content":"Olá,"},"done":false}',
          '{"message":{"content":" mundo"},"done":false}',
          '{"message":{},"done":true,"prompt_eval_count":10,"eval_count":5}',
        ].join('\n'),
      );
    const provider = makeProvider(fetchFn);

    const chunks: ChatChunk[] = [];
    for await (const chunk of provider.chat({
      model: modelRef,
      messages: [{ role: 'user', content: 'Saude' }],
    })) {
      chunks.push(chunk);
    }

    expect(chunks).toEqual([
      { type: 'text', text: 'Olá,' },
      { type: 'text', text: ' mundo' },
      { type: 'usage', usage: { inputTokens: 10, outputTokens: 5 } },
      { type: 'done' },
    ]);
  });

  it('complete: abort signal propaga o AbortError do fetch', async () => {
    const controller = new AbortController();
    controller.abort();
    const fetchFn = async (
      _url: string | URL | Request,
      init?: RequestInit,
    ): Promise<Response> => {
      if (init?.signal?.aborted) {
        throw new DOMException('The operation was aborted.', 'AbortError');
      }
      return okJson({});
    };
    const provider = makeProvider(fetchFn);

    await expect(
      provider.complete({ model: modelRef, prompt: 'teste' }, controller.signal),
    ).rejects.toThrow('The operation was aborted.');
  });
});
