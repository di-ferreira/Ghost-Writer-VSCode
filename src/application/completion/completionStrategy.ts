import type {
  ChatMessage,
  ChatRequest,
  InfillRequest,
  ModelRef,
  ProviderCapabilities,
} from '../../domain/providers/types';

/**
 * Estratégia de decisão FIM vs fallback de continuação (chat) para
 * autocomplete inline.
 *
 * Módulo puro: sem VS Code, sem fetch, sem side effects. O consumo do plano
 * (chamar o provedor, debounce, cancelamento) é responsabilidade de T3.02.
 */

export type CompletionStrategy = 'fim' | 'chat-continuation';

export interface InlineCompletionInput {
  readonly model: ModelRef;
  readonly prefix: string;
  readonly suffix: string;
  readonly maxOutputTokens?: number;
  readonly temperature?: number;
  readonly stop?: readonly string[];
}

export interface FimPlan {
  readonly strategy: 'fim';
  readonly request: InfillRequest;
}

export interface ChatContinuationPlan {
  readonly strategy: 'chat-continuation';
  readonly request: ChatRequest;
}

export type InlineCompletionPlan = FimPlan | ChatContinuationPlan;

/**
 * O modelo expõe infill/FIM quando `fim` não é null.
 * No domínio, `fim: 'suffix' | 'native' | null`.
 */
function isFimSupported(capabilities: ProviderCapabilities): boolean {
  return capabilities.fim !== null;
}

/**
 * Escolhe a estratégia de autocomplete inline:
 * - `fim` quando o modelo expõe FIM e o provedor implementa `infill`;
 * - `chat-continuation` em todos os demais casos.
 */
export function selectCompletionStrategy(
  capabilities: ProviderCapabilities,
  hasInfill: boolean,
): CompletionStrategy {
  return isFimSupported(capabilities) && hasInfill
    ? 'fim'
    : 'chat-continuation';
}

/**
 * Monta um `InfillRequest` a partir do input de autocomplete inline.
 *
 * `stop` não é mapeado: o domínio (`InfillRequest`) não expõe o campo;
 * eventual tratamento de stop vem em fases futuras.
 */
export function buildInfillRequest(input: InlineCompletionInput): InfillRequest {
  return {
    model: input.model,
    prefix: input.prefix,
    suffix: input.suffix,
    maxOutputTokens: input.maxOutputTokens,
    temperature: input.temperature,
  };
}

const CONTINUATION_SYSTEM_PROMPT =
  'Continue o texto exatamente no ponto em que ele termina. ' +
  'Não explique, não repita o prefixo e não use markdown ou cercas de código. ' +
  'Escreva apenas a continuação do texto, no mesmo estilo e tom.';

/**
 * Monta o `ChatRequest` de fallback de continuação. O usuário recebe o
 * prefixo e, quando houver, o sufixo, delimitados de forma explícita, com
 * pedido de continuação natural entre eles.
 *
 * Não inventa contexto literário (personagens, lugares, glossário): isso
 * entra em fases futuras.
 */
export function buildContinuationChatRequest(input: InlineCompletionInput): ChatRequest {
  const userLines: string[] = ['Contexto (prefixo):', `«${input.prefix}»`];
  if (input.suffix.length > 0) {
    userLines.push('Contexto (sufixo):', `«${input.suffix}»`);
    userLines.push('Escreva a continuação natural que conecta o prefixo ao sufixo.');
  } else {
    userLines.push('Escreva a continuação natural do prefixo.');
  }

  const messages: ChatMessage[] = [
    { role: 'system', content: CONTINUATION_SYSTEM_PROMPT },
    { role: 'user', content: userLines.join('\n') },
  ];

  return {
    model: input.model,
    messages,
    maxOutputTokens: input.maxOutputTokens,
    temperature: input.temperature,
  };
}

/**
 * Planeja o autocomplete inline: escolhe a estratégia e monta a request
 * correspondente.
 */
export function planInlineCompletion(
  input: InlineCompletionInput,
  capabilities: ProviderCapabilities,
  hasInfill: boolean,
): InlineCompletionPlan {
  if (selectCompletionStrategy(capabilities, hasInfill) === 'fim') {
    return { strategy: 'fim', request: buildInfillRequest(input) };
  }
  return {
    strategy: 'chat-continuation',
    request: buildContinuationChatRequest(input),
  };
}
