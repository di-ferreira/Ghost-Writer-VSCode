import type {
  ChatChunk,
  ChatRequest,
  CompletionRequest,
  CompletionResult,
  ConnectionResult,
  EmbedRequest,
  EmbedResult,
  InfillRequest,
  InfillResult,
  ModelInfo,
  ProviderCapabilities,
  ProviderKind,
} from './types';

/**
 * Porta do domínio para provedores de IA (docs/ARCHITECTURE.md §2 — camada
 * Domain). Implementações concretas vivem em src/infrastructure/providers/.
 *
 * Este contrato é puro: não depende de VS Code, React nem de SDK de provedor.
 */
export interface AIProvider {
  readonly id: string;
  readonly kind: ProviderKind;
  readonly name: string;

  validateConnection(signal?: AbortSignal): Promise<ConnectionResult>;
  listModels(signal?: AbortSignal): Promise<ModelInfo[]>;
  capabilities(modelId: string): ProviderCapabilities;

  chat(request: ChatRequest, signal?: AbortSignal): AsyncIterable<ChatChunk>;
  complete(request: CompletionRequest, signal?: AbortSignal): Promise<CompletionResult>;

  /** Opcional: só existe quando `capabilities().fim !== null`. */
  infill?(request: InfillRequest, signal?: AbortSignal): Promise<InfillResult>;
  embed?(request: EmbedRequest, signal?: AbortSignal): Promise<EmbedResult>;
}
