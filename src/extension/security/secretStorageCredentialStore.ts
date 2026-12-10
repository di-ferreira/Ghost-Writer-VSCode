import type * as vscode from 'vscode';
import type { CredentialStore } from '../../application/ports/credentialStore';

/**
 * Gera a chave de armazenamento usada pelo vscode.SecretStorage.
 *
 * Exportada para testar o formato da chave sem instanciar o adaptador.
 */
export function credentialKey(providerId: string): string {
  return `story-writer.provider.${providerId}.apiKey`;
}

/**
 * Adaptador do CredentialStore sobre vscode.SecretStorage.
 *
 * O segredo nunca é logado nem exposto em mensagens de erro.
 */
export class SecretStorageCredentialStore implements CredentialStore {
  constructor(private readonly secrets: vscode.SecretStorage) {}

  async get(providerId: string): Promise<string | undefined> {
    const value = await this.secrets.get(credentialKey(providerId));
    return value ? value : undefined;
  }

  async set(providerId: string, secret: string): Promise<void> {
    if (!providerId) {
      throw new Error('providerId must not be empty');
    }
    if (!secret.trim()) {
      throw new Error('secret must not be empty');
    }
    await this.secrets.store(credentialKey(providerId), secret);
  }

  async delete(providerId: string): Promise<void> {
    await this.secrets.delete(credentialKey(providerId));
  }
}
