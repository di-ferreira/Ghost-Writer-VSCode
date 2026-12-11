import type { ChatRequest, ModelRef } from '../../domain/providers/types';

export type RewritePresetId =
  | 'clarity'
  | 'concise'
  | 'descriptive'
  | 'formal'
  | 'informal'
  | 'grammar';

export interface RewritePreset {
  readonly id: RewritePresetId;
  readonly label: string;
  readonly instruction: string;
}

export const REWRITE_PRESETS: readonly RewritePreset[] = [
  { id: 'clarity', label: 'Mais claro', instruction: 'Reescreva para ficar mais claro e fácil de entender, preservando o sentido.' },
  { id: 'concise', label: 'Mais conciso', instruction: 'Reescreva de forma mais concisa, removendo repetições e excesso, preservando o sentido.' },
  { id: 'descriptive', label: 'Mais descritivo', instruction: 'Reescreva de forma mais descritiva e vívida, preservando o sentido e a voz.' },
  { id: 'formal', label: 'Tom mais formal', instruction: 'Reescreva com tom mais formal, preservando o sentido.' },
  { id: 'informal', label: 'Tom mais informal', instruction: 'Reescreva com tom mais natural e informal, preservando o sentido.' },
  { id: 'grammar', label: 'Corrigir gramática', instruction: 'Corrija gramática, pontuação e concordância, preservando o sentido e o estilo.' },
] as const;

export function getRewritePreset(id: RewritePresetId): RewritePreset {
  const preset = REWRITE_PRESETS.find((p) => p.id === id);
  if (!preset) {
    throw new Error(`Preset de reescrita desconhecido: ${id}`);
  }
  return preset;
}

export interface BuildRewriteRequestInput {
  readonly model: ModelRef;
  readonly selectedText: string;
  readonly presetId: RewritePresetId;
  readonly customInstruction?: string;
  readonly maxOutputTokens?: number;
  readonly temperature?: number;
}

const REWRITE_SYSTEM_PROMPT =
  'Você é um assistente de reescrita literária. ' +
  'Reescreva apenas o trecho fornecido, seguindo a instrução. ' +
  'Não explique, não comente, não use markdown ou cercas de código. ' +
  'Preserve o idioma original do trecho.';

export function buildRewriteChatRequest(input: BuildRewriteRequestInput): ChatRequest {
  const preset = getRewritePreset(input.presetId);
  const extra = input.customInstruction?.trim();
  const instruction = extra ? `${preset.instruction}\nInstrução adicional: ${extra}` : preset.instruction;

  return {
    model: input.model,
    messages: [
      { role: 'system', content: REWRITE_SYSTEM_PROMPT },
      {
        role: 'user',
        content: `${instruction}\n\nTrecho original:\n«${input.selectedText}»\n\nResponda apenas com o trecho reescrito.`,
      },
    ],
    maxOutputTokens: input.maxOutputTokens,
    temperature: input.temperature,
  };
}
