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
