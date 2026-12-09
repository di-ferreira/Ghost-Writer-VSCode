import { describe, expect, it } from 'vitest';
import type { AIProvider } from '../../../src/domain/providers/aiProvider';
import type {
  ChatChunk,
  ProviderCapabilities,
  ProviderKind,
} from '../../../src/domain/providers/types';
import { ProviderRegistry } from '../../../src/domain/providers/providerRegistry';

/**
 * Fake mínimo que implementa o contrato AIProvider. Os métodos podem lançar
 * "not used", pois esses testes só exercitam o registry, não as operações do
 * provider em si.
 */
function makeFakeProvider(id: string, kind: ProviderKind = 'lmstudio'): AIProvider {
  const capabilities: ProviderCapabilities = {
    chat: false,
    streaming: false,
    tools: false,
    fim: null,
    structuredJson: null,
    vision: false,
    embeddings: false,
  };

  const notUsed = () => Promise.reject(new Error('not used'));

  async function* notUsedIterable(): AsyncGenerator<ChatChunk, unknown, unknown> {
    throw new Error('not used');
  }

  return {
    id,
    kind,
    name: `Fake ${id}`,
    validateConnection: notUsed,
    listModels: notUsed,
    capabilities: () => capabilities,
    chat: () => notUsedIterable(),
    complete: notUsed,
  };
}

describe('ProviderRegistry', () => {
  it('registra e recupera provider pelo id', () => {
    const registry = new ProviderRegistry();
    const provider = makeFakeProvider('lmstudio-1');

    registry.register(provider);

    expect(registry.get('lmstudio-1')).toBe(provider);
    expect(registry.has('lmstudio-1')).toBe(true);
  });

  it('rejeita id duplicado', () => {
    const registry = new ProviderRegistry();
    const provider = makeFakeProvider('ollama-1');

    registry.register(provider);

    expect(() => registry.register(makeFakeProvider('ollama-1'))).toThrow(
      /Provider already registered: ollama-1/,
    );
  });

  it('list() preserva a ordem de registro', () => {
    const registry = new ProviderRegistry();
    const a = makeFakeProvider('a');
    const b = makeFakeProvider('b');
    const c = makeFakeProvider('c');

    registry.register(a);
    registry.register(b);
    registry.register(c);

    expect(registry.list()).toEqual([a, b, c]);
  });

  it('list() retorna uma cópia: mutar o resultado não afeta o interno', () => {
    const registry = new ProviderRegistry();
    const a = makeFakeProvider('a');
    const b = makeFakeProvider('b');

    registry.register(a);
    registry.register(b);

    const list = registry.list() as AIProvider[];
    list.push(makeFakeProvider('injected'));
    list[0] = makeFakeProvider('mutated');

    expect(registry.list()).toEqual([a, b]);
  });

  it('get() retorna undefined para id inexistente', () => {
    const registry = new ProviderRegistry();

    expect(registry.get('inexistente')).toBeUndefined();
    expect(registry.has('inexistente')).toBe(false);
  });

  it('remove() retorna boolean e remove o provider', () => {
    const registry = new ProviderRegistry();
    const provider = makeFakeProvider('a');

    registry.register(provider);

    expect(registry.remove('a')).toBe(true);
    expect(registry.get('a')).toBeUndefined();
    expect(registry.remove('a')).toBe(false);
  });
});
