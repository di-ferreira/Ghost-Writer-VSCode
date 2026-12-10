import type * as vscode from 'vscode';
import { describe, expect, it } from 'vitest';
import {
  SecretStorageCredentialStore,
  credentialKey,
} from '../../src/extension/security/secretStorageCredentialStore';

/**
 * Mock em memória de vscode.SecretStorage.
 *
 * Apenas as assinaturas usadas pelo adaptador; nenhum import em runtime do
 * vscode (tipo apenas, para satisfazer o contrato do construtor).
 */
function createMockSecretStorage(
  initial: Record<string, string> = {},
): vscode.SecretStorage & { map: Map<string, string> } {
  const map = new Map<string, string>(Object.entries(initial));

  const onDidChange: vscode.Event<vscode.SecretStorageChangeEvent> = () => ({
    dispose: () => undefined,
  });

  return {
    map,
    keys: () => Promise.resolve([...map.keys()]),
    get: (key: string): Thenable<string | undefined> =>
      Promise.resolve(map.get(key)),
    store: (key: string, value: string): Thenable<void> => {
      map.set(key, value);
      return Promise.resolve();
    },
    delete: (key: string): Thenable<void> => {
      map.delete(key);
      return Promise.resolve();
    },
    onDidChange,
  };
}

describe('credentialKey', () => {
  it('usa o prefixo esperado story-writer.provider.<id>.apiKey', () => {
    expect(credentialKey('openai')).toBe('story-writer.provider.openai.apiKey');
  });

  it('distingui as chaves por providerId', () => {
    expect(credentialKey('openai')).not.toBe(credentialKey('anthropic'));
  });
});

describe('SecretStorageCredentialStore', () => {
  it('set/get faz roundtrip do segredo', async () => {
    const secrets = createMockSecretStorage();
    const store = new SecretStorageCredentialStore(secrets);

    await store.set('openai', 'sk-12345');

    await expect(store.get('openai')).resolves.toBe('sk-12345');
  });

  it('get de chave inexistente retorna undefined', async () => {
    const secrets = createMockSecretStorage();
    const store = new SecretStorageCredentialStore(secrets);

    await expect(store.get('openai')).resolves.toBeUndefined();
  });

  it('get normaliza valor vazio para undefined', async () => {
    const secrets = createMockSecretStorage({
      'story-writer.provider.openai.apiKey': '',
    });
    const store = new SecretStorageCredentialStore(secrets);

    await expect(store.get('openai')).resolves.toBeUndefined();
  });

  it('delete remove o segredo', async () => {
    const secrets = createMockSecretStorage();
    const store = new SecretStorageCredentialStore(secrets);

    await store.set('openai', 'sk-12345');
    await store.delete('openai');

    await expect(store.get('openai')).resolves.toBeUndefined();
    expect(secrets.map.has('story-writer.provider.openai.apiKey')).toBe(false);
  });

  it('set com secret vazio ou apenas espaços lança erro', async () => {
    const secrets = createMockSecretStorage();
    const store = new SecretStorageCredentialStore(secrets);

    await expect(store.set('openai', '')).rejects.toThrow(
      'secret must not be empty',
    );
    await expect(store.set('openai', '   ')).rejects.toThrow(
      'secret must not be empty',
    );
  });

  it('set com providerId vazio lança erro', async () => {
    const secrets = createMockSecretStorage();
    const store = new SecretStorageCredentialStore(secrets);

    await expect(store.set('', 'sk-12345')).rejects.toThrow(
      'providerId must not be empty',
    );
  });

  it('o segredo é salvo sob a chave do provider correspondente', async () => {
    const secrets = createMockSecretStorage();
    const store = new SecretStorageCredentialStore(secrets);

    await store.set('anthropic', 'sk-ant-1');

    expect(secrets.map.get('story-writer.provider.anthropic.apiKey')).toBe(
      'sk-ant-1',
    );
  });
});
