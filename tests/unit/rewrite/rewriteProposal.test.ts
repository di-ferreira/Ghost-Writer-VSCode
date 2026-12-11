import { describe, expect, it } from 'vitest';
import { diffLines, summarizeDiff, createRewriteProposal, applyRewriteProposal } from '../../../src/application/rewrite';

describe('diffLines', () => {
  it('retorna equal quando textos iguais', () => {
    expect(diffLines('a\nb', 'a\nb')).toEqual([
      { kind: 'equal', text: 'a' },
      { kind: 'equal', text: 'b' },
    ]);
  });

  it('marca inserções e remoções', () => {
    const diff = diffLines('a\nb\nc', 'a\nc\nd');
    expect(diff).toEqual([
      { kind: 'equal', text: 'a' },
      { kind: 'delete', text: 'b' },
      { kind: 'equal', text: 'c' },
      { kind: 'insert', text: 'd' },
    ]);
    expect(summarizeDiff(diff)).toEqual({ added: 1, removed: 1, unchanged: 2 });
  });
});

describe('rewrite proposal', () => {
  it('cria proposta com hash e diff', () => {
    const proposal = createRewriteProposal({
      presetId: 'clarity',
      originalText: 'texto velho',
      proposedText: 'texto novo',
      now: new Date('2026-01-01T00:00:00Z'),
    });
    expect(proposal.originalHash).toHaveLength(64);
    expect(proposal.summary.removed).toBe(1);
    expect(proposal.summary.added).toBe(1);
    expect(proposal.createdAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('aceita aplicação quando hash bate', () => {
    const proposal = createRewriteProposal({ presetId: 'formal', originalText: 'A', proposedText: 'B' });
    expect(applyRewriteProposal(proposal, 'A')).toEqual({ ok: true, replacementText: 'B' });
  });

  it('bloqueia quando documento mudou', () => {
    const proposal = createRewriteProposal({ presetId: 'formal', originalText: 'A', proposedText: 'B' });
    expect(applyRewriteProposal(proposal, 'A mudou')).toEqual({ ok: false, reason: 'document_changed' });
  });

  it('bloqueia proposta vazia', () => {
    const proposal = createRewriteProposal({ presetId: 'formal', originalText: 'A', proposedText: '   ' });
    expect(applyRewriteProposal(proposal, 'A')).toEqual({ ok: false, reason: 'empty_proposal' });
  });
});
