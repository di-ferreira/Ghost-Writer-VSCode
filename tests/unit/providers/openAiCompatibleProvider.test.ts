import { describe, expect, it } from 'vitest';
import type { ChatChunk } from '../../../src/domain/providers/types';
import { OpenAiCompatibleProvider } from '../../../src/infrastructure/providers';

const BASE_URL = 'http://127.0.0.1:8080/v1';

function makeProvider(fetchFn: typeof fetch, overrides?: Record<string, unknown>) {
  return new OpenAiCompatibleProvider({
    id: 'llama-swap',
    name: 'llama-swap',
    baseUrl: BASE_URL,
    apiKey: 'secret-key',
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

function sseResponse(body: string): Response {
  return new Response(body, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

const modelRef = { providerId: 'llama-swap', modelId: 'llama3.1:8b' };

describe('OpenAiCompatibleProvider', () => {
  it('validateConnection: sucesso retorna ok, latência e modelsFound', async () => {
    const fetchFn = async () => okJson({ data: [{}, {}] });
    const provider = makeProvider(fetchFn);

    const result = await provider.validateConnection();

    expect(result.ok).toBe(true);
    expect(result.modelsFound).toBe(2);
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
    expect(result.message).toContain('2 modelos');
  });

  it('validateConnection: HTTP 500 retorna ok=false sem vazar a chave', async () => {
    const fetchFn = async () =>
      new Response('internal server error', { status: 500 });
    const provider = makeProvider(fetchFn);

    const result = await provider.validateConnection();

    expect(result.ok).toBe(false);
    expect(result.message).not.toContain('secret-key');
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

  it('listModels: mapeia id, name e context_length para ModelInfo', async () => {
    const fetchFn = async () =>
      okJson({
        data: [
          { id: 'llama3.1:8b', name: 'Llama 3.1 8B', context_length: 8192 },
          { id: 'mistral:7b', context_window: 32768, max_output: 4096 },
        ],
      });
    const provider = makeProvider(fetchFn);

    const models = await provider.listModels();

    expect(models).toHaveLength(2);
    expect(models[0]).toEqual({
      ref: { providerId: 'llama-swap', modelId: 'llama3.1:8b' },
      displayName: 'Llama 3.1 8B',
      contextLength: 8192,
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
    expect(models[1]!.ref).toEqual({ providerId: 'llama-swap', modelId: 'mistral:7b' });
    expect(models[1]!.displayName).toBe('mistral:7b');
    expect(models[1]!.contextLength).toBe(32768);
    expect(models[1]!.maxOutput).toBe(4096);
  });

  it('complete: non-stream retorna text e usage mapeados', async () => {
    const fetchFn = async () =>
      okJson({
        choices: [{ message: { content: 'Olá, mundo' } }],
        usage: { prompt_tokens: 10, completion_tokens: 5 },
      });
    const provider = makeProvider(fetchFn);

    const result = await provider.complete({
      model: modelRef,
      prompt: 'Escreva uma saudação',
    });

    expect(result.text).toBe('Olá, mundo');
    expect(result.usage).toEqual({ inputTokens: 10, outputTokens: 5 });
  });

  it('chat: SSE com dois deltas de texto e [DONE] emite text + done', async () => {
    const fetchFn = async () =>
      sseResponse(
        [
          'data: {"choices":[{"delta":{"content":"Olá,"}}]}',
          'data: {"choices":[{"delta":{"content":" mundo"}}]}',
          'data: [DONE]',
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
      { type: 'done' },
    ]);
  });

  it('chat: emite reasoning quando reasoning_content está presente', async () => {
    const fetchFn = async () =>
      sseResponse(
        [
          'data: {"choices":[{"delta":{"reasoning_content":"Pensando..."}}]}',
          'data: {"choices":[{"delta":{"content":"Resposta"}}]}',
          'data: [DONE]',
        ].join('\n'),
      );
    const provider = makeProvider(fetchFn);

    const chunks: ChatChunk[] = [];
    for await (const chunk of provider.chat({
      model: modelRef,
      messages: [{ role: 'user', content: 'Pergunta' }],
    })) {
      chunks.push(chunk);
    }

    expect(chunks).toEqual([
      { type: 'reasoning', text: 'Pensando...' },
      { type: 'text', text: 'Resposta' },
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
