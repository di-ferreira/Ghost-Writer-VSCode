import { describe, expect, it } from 'vitest';

import { redactPaths, redactSecrets, redactSensitiveText } from '../../src/application/logging/redact';

describe('redactSecrets', () => {
  it('redige Bearer tokens', () => {
    expect(redactSecrets('Authorization: Bearer sk-abc123SECRET')).toBe('Authorization: Bearer [REDACTED]');
  });

  it('redige api_key em pares chave=valor', () => {
    expect(redactSecrets('api_key=supersecret')).toBe('api_key=[REDACTED]');
  });

  it('redige chaves estilo sk-', () => {
    expect(redactSecrets('erro com sk-abcdef1234567890')).toBe('erro com [REDACTED]');
  });
});

describe('redactPaths', () => {
  it('normaliza caminho Windows mantendo segmento src/', () => {
    const input = 'at C:\\Projetos\\Ghost-Writer-VSCode\\src\\extension\\foo.ts:10';
    expect(redactPaths(input)).toContain('src/extension/foo.ts:10');
    expect(redactPaths(input)).not.toContain('C:\\Projetos');
  });

  it('normaliza caminho Unix mantendo segmento tests/', () => {
    const input = 'at /home/user/proj/tests/unit/x.test.ts:1';
    expect(redactPaths(input)).toContain('tests/unit/x.test.ts:1');
  });
});

describe('redactSensitiveText', () => {
  it('aplica redação de segredos e caminhos', () => {
    const input = 'Bearer topsecret em C:\\repo\\src\\a.ts';
    const out = redactSensitiveText(input);
    expect(out).toContain('[REDACTED]');
    expect(out).not.toContain('topsecret');
    expect(out).not.toContain('C:\\repo');
  });
});
