import { describe, expect, it } from 'vitest';
import { LmStudioProvider } from '../../../src/infrastructure/providers';

const BASE_URL = 'http://127.0.0.1:1234/v1';

function makeProvider(fetchFn: typeof fetch, overrides?: Record<string, unknown>) {
  return new LmStudioProvider({
    id: 'lm-studio',
    name: 'LM Studio',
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

describe('LmStudioProvider', () => {
  it('instancia com kind lmstudio e id/name da configuração', () => {
    const provider = makeProvider(async () => okJson({}));

    expect(provider.kind).toBe('lmstudio');
    expect(provider.id).toBe('lm-studio');
    expect(provider.name).toBe('LM Studio');
  });

  it('validateConnection: sucesso retorna ok, latência e modelsFound (herança)', async () => {
    const fetchFn = async () => okJson({ data: [{ id: 'llama3.1:8b' }] });
    const provider = makeProvider(fetchFn);

    const result = await provider.validateConnection();

    expect(result.ok).toBe(true);
    expect(result.modelsFound).toBe(1);
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
    expect(result.message).toContain('1 modelos');
  });

  it('validateConnection: falha HTTP retorna ok=false sem vazar a chave', async () => {
    const fetchFn = async () => new Response('internal server error', { status: 500 });
    const provider = makeProvider(fetchFn);

    const result = await provider.validateConnection();

    expect(result.ok).toBe(false);
    expect(result.message).not.toContain('secret-key');
    expect(result.modelsFound).toBeUndefined();
  });

  it('capabilities(): retorna o objeto esperado do domínio', () => {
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
