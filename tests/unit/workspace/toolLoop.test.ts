import { describe, expect, it, vi } from 'vitest';
import { runToolLoop } from '../../../src/application/workspace';

describe('runToolLoop', () => {
  it('executa e para quando não há mais tool calls', async () => {
    const exec = vi.fn(async () => ({ ok: true }));
    const nextToolCalls = vi.fn(async () => []);
    const r = await runToolLoop({
      initialToolCalls: [{ id: '1', name: 'list_files', argumentsJson: '{}' }],
      allowed: ['list_files'],
      exec,
      nextToolCalls,
    });
    expect(r.steps).toBe(1);
    expect(exec).toHaveBeenCalledTimes(1);
    expect(r.messages[0]).toMatchObject({ role: 'tool', toolCallId: '1' });
  });
});
