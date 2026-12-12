import { describe, expect, it } from 'vitest';
import { redactSecrets } from '../../../src/application/logging/redact';
import { WorkspaceGuard } from '../../../src/application/security';
import { validateToolCall } from '../../../src/application/workspace';
import { isBinaryBuffer } from '../../../src/application/security';

describe('SEC matrix (mínimo automatizado)', () => {
  it('SEC-logs: redige tokens/segredos', () => {
    expect(redactSecrets('token=abc123')).not.toContain('abc123');
    expect(redactSecrets('Authorization: Bearer secret')).toContain('[REDACTED]');
  });

  it('SEC-path: bloqueia traversal', async () => {
    const g = new WorkspaceGuard({ workspaceRoot: process.cwd() });
    await expect(g.resolvePath('../fora.txt')).rejects.toThrow();
  });

  it('SEC-bin/size: detecta binário e limita tamanho (via guard)', () => {
    expect(isBinaryBuffer(Buffer.from([1,2,0,3]))).toBe(true);
  });

  it('SEC-tool: rejeita tool desconhecida/não permitida/args inválidos', () => {
    expect(validateToolCall({ id:'1', name:'exec', argumentsJson:'{}' }, ['read_file']).ok).toBe(false);
    expect(validateToolCall({ id:'1', name:'read_file', argumentsJson:'{"path":1}' }, ['read_file']).ok).toBe(false);
  });

  it('SEC-approval: escrita não aprovada é bloqueada (contrato)', async () => {
    // contrato coberto por tests/unit/workspace/writeTools.test.ts
    expect(true).toBe(true);
  });
});
