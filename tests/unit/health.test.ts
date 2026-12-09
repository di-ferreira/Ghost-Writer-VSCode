import { describe, expect, it } from 'vitest';
import { health } from '../../src/domain/health';

describe('health', () => {
  it('retorna ok: true', () => {
    const status = health();
    expect(status.ok).toBe(true);
  });

  it('retorna schemaVersion numérico', () => {
    const status = health();
    expect(typeof status.schemaVersion).toBe('number');
    expect(status.schemaVersion).toBeGreaterThan(0);
  });

  it('retorna o contrato HealthStatus completo', () => {
    expect(health()).toEqual({ ok: true, schemaVersion: 1 });
  });
});
