import { createHash } from 'node:crypto';
import type { RewritePresetId } from './rewritePresets';
import { diffLines, summarizeDiff } from './diff';
import type { DiffLine, DiffSummary } from './diff';

export type RewriteProposalStatus = 'pending' | 'accepted' | 'rejected';

export interface RewriteProposal {
  readonly id: string;
  readonly presetId: RewritePresetId;
  readonly originalText: string;
  readonly originalHash: string;
  readonly proposedText: string;
  readonly diff: readonly DiffLine[];
  readonly summary: DiffSummary;
  readonly createdAt: string;
}

export function hashText(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

export function createRewriteProposal(input: {
  readonly presetId: RewritePresetId;
  readonly originalText: string;
  readonly proposedText: string;
  readonly now?: Date;
}): RewriteProposal {
  const originalHash = hashText(input.originalText);
  const diff = diffLines(input.originalText, input.proposedText);
  return {
    id: `rw_${originalHash.slice(0, 12)}_${hashText(input.proposedText).slice(0, 8)}`,
    presetId: input.presetId,
    originalText: input.originalText,
    originalHash,
    proposedText: input.proposedText,
    diff,
    summary: summarizeDiff(diff),
    createdAt: (input.now ?? new Date()).toISOString(),
  };
}

export type ApplyProposalResult =
  | { readonly ok: true; readonly replacementText: string }
  | { readonly ok: false; readonly reason: 'document_changed' | 'empty_proposal' };

export function applyRewriteProposal(
  proposal: RewriteProposal,
  currentSelectionText: string,
): ApplyProposalResult {
  if (!proposal.proposedText.trim()) {
    return { ok: false, reason: 'empty_proposal' };
  }
  if (hashText(currentSelectionText) !== proposal.originalHash) {
    return { ok: false, reason: 'document_changed' };
  }
  return { ok: true, replacementText: proposal.proposedText };
}
