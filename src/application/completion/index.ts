export type {
  InlineCompletionInput,
  InlineCompletionPlan,
  FimPlan,
  ChatContinuationPlan,
  CompletionStrategy,
} from './completionStrategy';

export {
  selectCompletionStrategy,
  buildInfillRequest,
  buildContinuationChatRequest,
  planInlineCompletion,
} from './completionStrategy';

export type { CompletionContext } from './contextWindow';
export { extractCompletionContext } from './contextWindow';

export {
  normalizeForComparison,
  sanitizeSuggestion,
  isLowQualitySuggestion,
  filterSuggestion,
} from './suggestionFilter';
