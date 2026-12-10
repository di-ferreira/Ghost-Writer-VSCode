import { describe, expect, it } from 'vitest';

import {
  buildContinuationChatRequest,
  buildInfillRequest,
  planInlineCompletion,
  selectCompletionStrategy,
} from '../../../src/application/completion';
import type {
  InlineCompletionInput,
  ChatContinuationPlan,
} from '../../../src/application/completion';
import type { ProviderCapabilities } from '../../../src/domain/providers/types';

function baseCapabilities(
  overrides: Partial<ProviderCapabilities> = {},
): ProviderCapabilities {
  return {
    chat: true,
    streaming: true,
    tools: false,
    fim: 'native',
    structuredJson: 'prompted',
    vision: false,
    embeddings: false,
    ...overrides,
  };
}

function baseInput(overrides: Partial<InlineCompletionInput> = {}): InlineCompletionInput {
  return {
    model: { providerId: 'ollama', modelId: 'llama3.1' },
    prefix: 'Era uma vez,',
    suffix: '',
    ...overrides,
  };
}

describe('selectCompletionStrategy', () => {
  it('seleciona FIM quando fim é native e hasInfill é true', () => {
    expect(selectCompletionStrategy(baseCapabilities(), true)).toBe('fim');
  });

  it('seleciona FIM quando fim é suffix e hasInfill é true', () => {
    expect(
      selectCompletionStrategy(baseCapabilities({ fim: 'suffix' }), true),
    ).toBe('fim');
  });

  it('cai em chat-continuation quando fim é null', () => {
    expect(
      selectCompletionStrategy(baseCapabilities({ fim: null }), true),
    ).toBe('chat-continuation');
  });

  it('cai em chat-continuation quando fim é suportado mas hasInfill é false', () => {
    expect(selectCompletionStrategy(baseCapabilities(), false)).toBe(
      'chat-continuation',
    );
  });
});

describe('buildInfillRequest', () => {
  it('mapeia os campos do input para o InfillRequest', () => {
    const input = baseInput({ maxOutputTokens: 64, temperature: 0.2 });
    const request = buildInfillRequest(input);

    expect(request).toEqual({
      model: input.model,
      prefix: input.prefix,
      suffix: input.suffix,
      maxOutputTokens: 64,
      temperature: 0.2,
    });
  });

  it('mantém os opcionais ausentes quando não são fornecidos', () => {
    const request = buildInfillRequest(baseInput());

    expect(request.maxOutputTokens).toBeUndefined();
    expect(request.temperature).toBeUndefined();
  });
});

describe('buildContinuationChatRequest', () => {
  it('monta system e user com o prefixo, sem sufixo', () => {
    const input = baseInput({ maxOutputTokens: 32, temperature: 0.3 });
    const request = buildContinuationChatRequest(input);

    expect(request.model).toBe(input.model);
    expect(request.temperature).toBe(0.3);
    expect(request.maxOutputTokens).toBe(32);
    expect(request.messages).toHaveLength(2);

    const system = request.messages[0]!;
    const user = request.messages[1]!;
    expect(system.role).toBe('system');
    expect(user.role).toBe('user');

    expect(system.content).toContain('Continue o texto exatamente no ponto');
    expect(system.content).toContain('não use markdown');
    expect(system.content).not.toContain('explicar');

    expect(user.content).toContain(input.prefix);
    expect(user.content).not.toContain('sufixo');
  });

  it('inclui o sufixo quando presente e pede continuação natural', () => {
    const input = baseInput({ suffix: 'e o mar.' });
    const request = buildContinuationChatRequest(input);

    const user = request.messages[1]!;
    expect(user.content).toContain(input.suffix);
    expect(user.content).toContain('continuação natural');
  });
});

describe('planInlineCompletion', () => {
  it('retorna plano FIM com InfillRequest quando suportado e hasInfill', () => {
    const input = baseInput({ maxOutputTokens: 64 });
    const plan = planInlineCompletion(input, baseCapabilities(), true);

    expect(plan.strategy).toBe('fim');
    if (plan.strategy !== 'fim') {
      throw new Error('esperado plano fim');
    }
    expect(plan.request).toEqual({
      model: input.model,
      prefix: input.prefix,
      suffix: input.suffix,
      maxOutputTokens: 64,
      temperature: undefined,
    });
  });

  it('retorna plano chat-continuation com ChatRequest quando fim é null', () => {
    const input = baseInput({ temperature: 0.2 });
    const plan = planInlineCompletion(input, baseCapabilities({ fim: null }), true);

    expect(plan.strategy).toBe('chat-continuation');
    if (plan.strategy !== 'chat-continuation') {
      throw new Error('esperado plano chat-continuation');
    }
    const chatPlan = plan as ChatContinuationPlan;
    expect(chatPlan.request.messages).toHaveLength(2);
    expect(chatPlan.request.temperature).toBe(0.2);
  });

  it('retorna plano chat-continuation quando fim é suportado mas hasInfill é false', () => {
    const input = baseInput();
    const plan = planInlineCompletion(input, baseCapabilities(), false);

    expect(plan.strategy).toBe('chat-continuation');
    if (plan.strategy !== 'chat-continuation') {
      throw new Error('esperado plano chat-continuation');
    }
    expect((plan as ChatContinuationPlan).request.messages[1]!.content).toContain(
      input.prefix,
    );
  });
});
