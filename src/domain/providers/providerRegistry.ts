import type { AIProvider } from './aiProvider';

/**
 * Registry em memória de provedores de IA (docs/ARCHITECTURE.md §2 — camada
 * Domain).
 *
 * Não depende de VS Code, React nem de SDK de provedor. A ordem de `list()`
 * é a ordem de registro (Map preserva a ordem de inserção) e o retorno é
 * sempre uma cópia, de modo que o chamado nunca mute o estado interno.
 */
export class ProviderRegistry {
  private providers = new Map<string, AIProvider>();

  /** Registra um provider. Lança `Error` se o id já estiver registrado. */
  register(provider: AIProvider): void {
    if (this.providers.has(provider.id)) {
      throw new Error(`Provider already registered: ${provider.id}`);
    }
    this.providers.set(provider.id, provider);
  }

  /** Busca um provider pelo id. Retorna `undefined` quando não existe. */
  get(id: string): AIProvider | undefined {
    return this.providers.get(id);
  }

  /** Lista todos os providers na ordem de registro (cópia readonly). */
  list(): readonly AIProvider[] {
    return Array.from(this.providers.values());
  }

  /** Verifica se um provider está registrado. */
  has(id: string): boolean {
    return this.providers.has(id);
  }

  /** Remove um provider. Retorna `true` se foi removido, `false` se não existia. */
  remove(id: string): boolean {
    return this.providers.delete(id);
  }
}
