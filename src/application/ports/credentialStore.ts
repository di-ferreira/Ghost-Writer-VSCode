/**
 * Porta de armazenamento de credenciais.
 *
 * Não conhece VS Code, provedores nem qualquer implementação concreta.
 * O adaptador (vscode.SecretStorage) deve ser fornecido pela camada de extensão.
 */
export interface CredentialStore {
  get(providerId: string): Promise<string | undefined>;
  set(providerId: string, secret: string): Promise<void>;
  delete(providerId: string): Promise<void>;
}
