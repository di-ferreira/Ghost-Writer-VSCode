import { describe, expect, it } from 'vitest';
import { planInlineCompletion, filterSuggestion } from '../../../src/application/completion';
import { buildRewriteChatRequest, createRewriteProposal, applyRewriteProposal } from '../../../src/application/rewrite';
import type { ProviderCapabilities } from '../../../src/domain/providers/types';

const capsNoFim: ProviderCapabilities = {
  chat: true, streaming: true, tools: false, fim: null, structuredJson: 'prompted', vision: false, embeddings: false,
};

describe('autocomplete flow (pure)', () => {
  it('planeja continuação por chat quando não há FIM e filtra sugestão repetida', () => {
    const plan = planInlineCompletion(
      { model: { providerId: 'llama-swap', modelId: 'm' }, prefix: 'Olá mundo', suffix: '' },
      capsNoFim,
      false,
    );
    expect(plan.strategy).toBe('chat-continuation');
    expect(filterSuggestion('Olá mundo', 'Olá mundo')).toBeNull();
    expect(filterSuggestion('  novo texto  ', 'Olá mundo')).toBe('novo texto');
  });
});

describe('rewrite flow (pure)', () => {
  it('monta request, cria proposta e aplica com validação de versão', () => {
    const req = buildRewriteChatRequest({
      model: { providerId: 'llama-swap', modelId: 'm' },
      selectedText: 'texto antigo',
      presetId: 'clarity',
    });
    expect(req.messages[1]?.content).toContain('texto antigo');

    const proposal = createRewriteProposal({ presetId: 'clarity', originalText: 'texto antigo', proposedText: 'texto novo' });
    expect(applyRewriteProposal(proposal, 'texto antigo')).toEqual({ ok: true, replacementText: 'texto novo' });
    expect(applyRewriteProposal(proposal, 'texto alterado').ok).toBe(false);
  });
});
