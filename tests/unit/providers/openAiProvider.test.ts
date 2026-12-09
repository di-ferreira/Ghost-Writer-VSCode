import { describe, expect, it } from 'vitest';
import { OpenAiProvider } from '../../../src/infrastructure/providers';

const BASE_URL = 'https://api.openai.com/v1';

function makeProvider(fetchFn: typeof fetch, overrides?: Record<string, unknown>) {
  return new OpenAiProvider({
    id: 'openai',
    name: 'OpenAI',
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

const modelRef = { providerId: 'openai', modelId: 'gpt-4o' };

describe('OpenAiProvider', () => {
  it('instancia com kind openai e id/name da configuração', () => {
    const provider = makeProvider(async () => okJson({}));

    expect(provider.kind).toBe('openai');
    expect(provider.id).toBe('openai');
    expect(provider.name).toBe('OpenAI');
  });

  it('complete: non-stream retorna text e usage mapeados (herança)', async () => {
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

  it('capabilities(): retorna as capacidades conservadoras herdadas da base', () => {
    const provider = makeProvider(async () => okJson({}));

    expect(provider.capabilities()).toEqual({
      chat: true,
      streaming: true,
      tools: false,
      fim: null,
      structuredJson: 'prompted',
      vision: false,
      embeddings: false,
    });
  });
});
