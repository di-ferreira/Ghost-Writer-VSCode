export interface TextChunk {
  readonly id: string;
  readonly path: string;
  readonly text: string;
}

export interface RetrievedChunk extends TextChunk {
  readonly score: number;
}

export interface Retriever {
  index(chunks: readonly TextChunk[]): Promise<void> | void;
  query(text: string, limit?: number): Promise<RetrievedChunk[]> | RetrievedChunk[];
}

export function chunkText(path: string, text: string, maxChars = 800): TextChunk[] {
  const parts: TextChunk[] = [];
  let i = 0;
  let idx = 0;
  while (i < text.length) {
    const slice = text.slice(i, i + maxChars);
    parts.push({ id: `${path}#${idx++}`, path, text: slice });
    i += maxChars;
  }
  return parts.filter((p) => p.text.trim().length > 0);
}

export class SimpleTextRetriever implements Retriever {
  private chunks: TextChunk[] = [];

  index(chunks: readonly TextChunk[]): void {
    this.chunks = [...chunks];
  }

  query(text: string, limit = 5): RetrievedChunk[] {
    const q = text.toLowerCase().split(/\s+/).filter(Boolean);
    if (q.length === 0) return [];
    return this.chunks
      .map((c) => {
        const lc = c.text.toLowerCase();
        const score = q.reduce((acc, token) => acc + (lc.includes(token) ? 1 : 0), 0);
        return { ...c, score };
      })
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }
}

// Interface preparada para embeddings/vector store (T8.03)
export interface EmbeddingVectorStore {
  upsert(items: readonly { id: string; vector: number[]; metadata: Record<string, string> }[]): Promise<void>;
  search(vector: number[], limit: number): Promise<{ id: string; score: number }[]>;
}
