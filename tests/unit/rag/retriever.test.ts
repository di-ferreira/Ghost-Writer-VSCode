import { describe, expect, it } from 'vitest';
import { chunkText, SimpleTextRetriever } from '../../../src/application/rag';

describe('rag retriever', () => {
  it('chunk e busca textual', () => {
    const chunks = chunkText('a.md', 'Ana foi ao porto. O porto era frio.', 20);
    const r = new SimpleTextRetriever();
    r.index(chunks);
    const hits = r.query('porto frio');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]?.path).toBe('a.md');
  });
});
