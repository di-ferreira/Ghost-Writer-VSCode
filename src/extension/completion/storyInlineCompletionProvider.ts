import * as vscode from 'vscode';
import type { Logger } from '../../application/ports/logger';
import { extractCompletionContext, planInlineCompletion } from '../../application/completion';
import type { InlineCompletionInput } from '../../application/completion';
import type { ProviderCapabilities } from '../../domain/providers/types';
import { OpenAiCompatibleProvider } from '../../infrastructure/providers/openAiCompatibleProvider';

const DEFAULT_DEBOUNCE_MS = 350;
const MAX_CONTEXT_CHARS = 4000;
const DEFAULT_MAX_OUTPUT_TOKENS = 96;
const ALLOWED_LANGUAGE_IDS = new Set(['markdown', 'plaintext']);

export interface StoryInlineCompletionProviderOptions {
  readonly logger: Logger;
  readonly baseUrl: string;
  readonly timeoutMs: number;
  readonly debounceMs?: number;
  readonly modelId?: string;
}

export function isCompletionLanguageSupported(languageId: string): boolean {
  return ALLOWED_LANGUAGE_IDS.has(languageId);
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = (): void => {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && (error.name === 'AbortError' || error.name === 'CanceledError');
}

export class StoryInlineCompletionProvider implements vscode.InlineCompletionItemProvider {
  private readonly logger: Logger;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly debounceMs: number;
  private readonly modelId: string | undefined;
  private currentAbort: AbortController | undefined;

  constructor(options: StoryInlineCompletionProviderOptions) {
    this.logger = options.logger;
    this.baseUrl = options.baseUrl;
    this.timeoutMs = options.timeoutMs;
    this.debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;
    this.modelId = options.modelId;
  }

  async provideInlineCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position,
    context: vscode.InlineCompletionContext,
    token: vscode.CancellationToken,
  ): Promise<vscode.InlineCompletionItem[] | vscode.InlineCompletionList | undefined> {
    void context;
    if (!isCompletionLanguageSupported(document.languageId)) {
      return [];
    }
    if (!this.baseUrl.trim()) {
      return [];
    }

    this.currentAbort?.abort();
    const abortController = new AbortController();
    this.currentAbort = abortController;
    const cancelSub = token.onCancellationRequested(() => abortController.abort());
    try {
      await delay(this.debounceMs, abortController.signal);
      if (token.isCancellationRequested || abortController.signal.aborted) {
        return [];
      }

      const offset = document.offsetAt(position);
      const before = document.getText(new vscode.Range(new vscode.Position(0, 0), position));
      const end = document.positionAt(document.getText().length);
      const after = document.getText(new vscode.Range(position, end));
      void offset;

      const { prefix, suffix } = extractCompletionContext(before, after, MAX_CONTEXT_CHARS);
      if (prefix.trim().length === 0) {
        return [];
      }

      const provider = new OpenAiCompatibleProvider({
        id: 'llama-swap',
        name: 'llama-swap',
        baseUrl: this.baseUrl,
        timeoutMs: this.timeoutMs,
      });

      const modelId = await this.resolveModelId(provider, abortController.signal);
      if (!modelId || abortController.signal.aborted) {
        return [];
      }

      const capabilities: ProviderCapabilities = provider.capabilities();
      const input: InlineCompletionInput = {
        model: { providerId: provider.id, modelId },
        prefix,
        suffix,
        maxOutputTokens: DEFAULT_MAX_OUTPUT_TOKENS,
        temperature: 0.2,
        stop: ['\n\n\n'],
      };
      const plan = planInlineCompletion(input, capabilities, typeof (provider as unknown as { infill?: unknown }).infill === 'function');

      let text = '';
      if (plan.strategy === 'fim') {
        const infillFn = (provider as unknown as { infill?: (req: unknown, signal?: AbortSignal) => Promise<{ text: string }> }).infill;
        if (typeof infillFn !== 'function') {
          return [];
        }
        const result = await infillFn(plan.request, abortController.signal);
        text = result.text;
      } else {
        for await (const chunk of provider.chat(plan.request, abortController.signal)) {
          if (abortController.signal.aborted || token.isCancellationRequested) {
            return [];
          }
          if (chunk.type === 'text' && chunk.text) {
            text += chunk.text;
          }
        }
      }

      if (!text || !text.trim()) {
        return [];
      }
      if (abortController.signal.aborted || token.isCancellationRequested) {
        return [];
      }

      return [new vscode.InlineCompletionItem(text)];
    } catch (error) {
      if (isAbortError(error) || abortController.signal.aborted || token.isCancellationRequested) {
        return [];
      }
      this.logger.warn('Autocomplete inline falhou', {
        message: error instanceof Error ? error.message : String(error),
      });
      return [];
    } finally {
      cancelSub.dispose();
      if (this.currentAbort === abortController) {
        this.currentAbort = undefined;
      }
    }
  }

  private async resolveModelId(
    provider: OpenAiCompatibleProvider,
    signal: AbortSignal,
  ): Promise<string | undefined> {
    if (this.modelId && this.modelId.trim()) {
      return this.modelId.trim();
    }
    try {
      const models = await provider.listModels(signal);
      return models[0]?.ref.modelId;
    } catch (error) {
      if (isAbortError(error) || signal.aborted) {
        return undefined;
      }
      this.logger.warn('Não foi possível listar modelos para autocomplete', {
        message: error instanceof Error ? error.message : String(error),
      });
      return undefined;
    }
  }
}

