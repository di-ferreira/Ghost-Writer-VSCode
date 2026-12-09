import { OpenAiCompatibleProvider } from './openAiCompatibleProvider';

/**
 * Configuração do adaptador LM Studio.
 *
 * LM Studio expõe uma API OpenAI-compatible (comum: http://127.0.0.1:1234/v1);
 * por isso este adaptador reutiliza toda a lógica HTTP/SSE de
 * {@link OpenAiCompatibleProvider}, forçando apenas `kind: 'lmstudio'` e os
 * defaults específicos.
 */
export interface LmStudioProviderConfig {
  readonly id: string;
  readonly name: string;
  /** URL base da API, incluindo o prefixo de versão (ex.: http://127.0.0.1:1234/v1). */
  readonly baseUrl: string;
  readonly apiKey?: string;
  readonly timeoutMs?: number;
  readonly fetchFn?: typeof fetch;
}

/**
 * Adaptador LM Studio: herda de {@link OpenAiCompatibleProvider} e força
 * `kind: 'lmstudio'`, sem duplicar nenhuma lógica de HTTP/SSE.
 */
export class LmStudioProvider extends OpenAiCompatibleProvider {
  constructor(config: LmStudioProviderConfig) {
    super({
      id: config.id,
      name: config.name,
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      timeoutMs: config.timeoutMs,
      fetchFn: config.fetchFn,
      // Força o kind específico; a base usaria 'openai-compatible' por padrão.
      kind: 'lmstudio',
    });
  }
}
