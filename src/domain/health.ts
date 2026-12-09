export interface HealthStatus {
  readonly ok: true;
  readonly schemaVersion: number;
}

/**
 * Verificação de saúde pura da extensão Story Writer.
 *
 * Retorna o estado atual do contrato de dados da aplicação e a
 * versão do schema. Não depende de VS Code, React ou qualquer
 * biblioteca externa (docs/ARCHITECTURE.md §2 — camada Domain).
 */
export function health(): HealthStatus {
  return {
    ok: true,
    schemaVersion: 1,
  };
}
