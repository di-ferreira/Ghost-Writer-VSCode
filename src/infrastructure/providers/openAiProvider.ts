import { OpenAiCompatibleProvider } from './openAiCompatibleProvider';

/**
 * Configuração do adaptador OpenAI.
 *
 * O adaptador reutiliza toda a lógica HTTP/SSE de
 * {@link OpenAiCompatibleProvider}, forçando apenas `kind: 'openai'`.
 * `baseUrl` é obrigatório: o valor típico (https://api.openai.com/v1) deve vir
 * da configuração do usuário, e não de um default hardcoded no adaptador.
 */
export interface OpenAiProviderConfig {
  id: string;
  name: string;
  /** URL base da API, incluindo o prefixo de versão (ex.: https://api.openai.com/v1). */
  baseUrl: string;
  apiKey?: string;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
}

/**
 * Adaptador OpenAI: herda de {@link OpenAiCompatibleProvider} e força
 * `kind: 'openai'`, sem duplicar nenhuma lógica de HTTP/SSE.
 *
 * `capabilities()` é herdado (conservador) porque a camada HTTP da base ainda
 * não envia `tools` nem `vision` no corpo do request; ampliar as capacidades
 * exigiria suportá-los na construção do corpo, não apenas no banner de
 * capabilities.
 */
export class OpenAiProvider extends OpenAiCompatibleProvider {
  constructor(config: OpenAiProviderConfig) {
    super({
      id: config.id,
      name: config.name,
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      timeoutMs: config.timeoutMs,
      fetchFn: config.fetchFn,
      // Força o kind específico; a base usaria 'openai-compatible' por padrão.
      kind: 'openai',
    });
  }
}
