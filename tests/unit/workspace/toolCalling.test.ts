import { describe, expect, it, vi } from 'vitest';
import { validateToolCall, executeToolCalls } from '../../../src/application/workspace';

describe('toolCalling', () => {
  it('valida args e rejeita ferramenta desconhecida', () => {
    expect(validateToolCall({ id: '1', name: 'rm_rf', argumentsJson: '{}' }, ['read_file'])).toMatchObject({ ok: false });
  });

  it('rejeita ferramenta não permitida', () => {
    expect(validateToolCall({ id: '1', name: 'read_file', argumentsJson: '{"path":"a.txt"}' }, ['list_files'])).toMatchObject({ ok: false });
  });

  it('parseia args válidos', () => {
    const r = validateToolCall({ id: '1', name: 'read_file', argumentsJson: '{"path":"a.txt"}' }, ['read_file']);
    expect(r).toMatchObject({ ok: true, name: 'read_file', args: { path: 'a.txt' } });
  });

  it('executeToolCalls não chama exec para inválido', async () => {
    const exec = vi.fn(async () => ({ ok: true }));
    const results = await executeToolCalls(
      [{ id: '1', name: 'read_file', argumentsJson: '{"path":"a.txt"}' }, { id: '2', name: 'edit_file', argumentsJson: '{"path":"a","content":"b"}' }],
      ['read_file'],
      exec,
    );
    expect(exec).toHaveBeenCalledTimes(1);
    expect(results[0]).toMatchObject({ ok: true });
    expect(results[1]).toMatchObject({ ok: false, name: 'edit_file' });
  });
});
