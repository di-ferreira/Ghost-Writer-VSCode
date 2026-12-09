import { describe, expect, it } from 'vitest';

import type { LogEntry } from '../../src/application/logging/noopLogger';
import { noopLogger, RecordingLogger } from '../../src/application/logging/noopLogger';

describe('noopLogger', () => {
  it('não lança em nenhum método com detalhes', () => {
    expect(() => noopLogger.debug('m', { a: 1 })).not.toThrow();
    expect(() => noopLogger.info('m', 'd')).not.toThrow();
    expect(() => noopLogger.warn('m', null)).not.toThrow();
    expect(() => noopLogger.error('m', new Error('x'))).not.toThrow();
  });

  it('não lança sem detalhes', () => {
    expect(() => noopLogger.debug('m')).not.toThrow();
    expect(() => noopLogger.info('m')).not.toThrow();
    expect(() => noopLogger.warn('m')).not.toThrow();
    expect(() => noopLogger.error('m')).not.toThrow();
  });
});

describe('RecordingLogger', () => {
  it('registra nível, mensagem e detalhes na ordem', () => {
    const logger = new RecordingLogger();
    logger.debug('d1', { a: 1 });
    logger.info('i1');
    logger.warn('w1', 'detalhes');
    const error = new Error('e1');
    logger.error('e1', error);

    expect(logger.entries).toEqual([
      { level: 'debug', message: 'd1', details: { a: 1 } },
      { level: 'info', message: 'i1' },
      { level: 'warn', message: 'w1', details: 'detalhes' },
      { level: 'error', message: 'e1', details: error },
    ]);
  });

  it('registra erro mesmo quando error for undefined', () => {
    const logger = new RecordingLogger();
    logger.error('sem error');

    expect(logger.entries).toEqual([{ level: 'error', message: 'sem error' }]);
  });

  it('entries é uma cópia congelada (frozen)', () => {
    const logger = new RecordingLogger();
    logger.info('m');

    expect(Object.isFrozen(logger.entries)).toBe(true);
  });

  it('mutar o array retornado não altera o logger interno', () => {
    const logger = new RecordingLogger();
    logger.info('m1');
    logger.warn('m2');

    const entries = logger.entries;
    // O array retornado é congelado: tentar empurrar itens lança erro.
    expect(() => (entries as LogEntry[]).push({ level: 'debug', message: 'hack', details: undefined }))
      .toThrow();

    expect(logger.entries).toEqual([
      { level: 'info', message: 'm1' },
      { level: 'warn', message: 'm2' },
    ]);
  });

  it('adicionar eventos depois da cópia não afeta a cópia anterior', () => {
    const logger = new RecordingLogger();
    logger.info('m1');

    const snapshot = logger.entries;
    logger.warn('m2');

    expect(snapshot).toEqual([{ level: 'info', message: 'm1' }]);
    expect(logger.entries).toHaveLength(2);
  });
});
