import { describe, expect, it } from 'vitest';
import { REWRITE_PRESETS, getRewritePreset, buildRewriteChatRequest } from '../../../src/application/rewrite';

const model = { providerId: 'llama-swap', modelId: 'm1' };

describe('rewrite presets', () => {
  it('expõe presets conhecidos', () => {
    expect(REWRITE_PRESETS.map((p) => p.id)).toContain('clarity');
    expect(REWRITE_PRESETS.map((p) => p.id)).toContain('grammar');
  });

  it('getRewritePreset retorna preset', () => {
    expect(getRewritePreset('concise').label).toBe('Mais conciso');
  });

  it('getRewritePreset lança para id inválido em runtime', () => {
    expect(() => getRewritePreset('x' as never)).toThrow(/desconhecido/);
  });
});

describe('buildRewriteChatRequest', () => {
  it('monta request com system e user contendo instrução e trecho', () => {
    const req = buildRewriteChatRequest({
      model,
      selectedText: 'Texto original',
      presetId: 'clarity',
      maxOutputTokens: 200,
      temperature: 0.4,
    });
    expect(req.model).toEqual(model);
    expect(req.maxOutputTokens).toBe(200);
    expect(req.temperature).toBe(0.4);
    expect(req.messages[0]?.role).toBe('system');
    expect(req.messages[1]?.role).toBe('user');
    expect(req.messages[1]?.content).toContain('Texto original');
    expect(req.messages[1]?.content).toContain('mais claro');
    expect(req.messages[1]?.content).toContain('Responda apenas com o trecho reescrito');
  });

  it('inclui instrução adicional quando fornecida', () => {
    const req = buildRewriteChatRequest({
      model,
      selectedText: 'Oi',
      presetId: 'formal',
      customInstruction: 'Mantenha curto.',
    });
    expect(req.messages[1]?.content).toContain('Instrução adicional: Mantenha curto.');
  });
});
