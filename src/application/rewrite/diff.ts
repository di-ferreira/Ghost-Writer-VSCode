export type DiffKind = 'equal' | 'insert' | 'delete';

export interface DiffLine {
  readonly kind: DiffKind;
  readonly text: string;
}

export function diffLines(before: string, after: string): DiffLine[] {
  const a = before.split(/\r?\n/);
  const b = after.split(/\r?\n/);
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    const row = dp[i]!;
    const nextRow = dp[i + 1]!;
    for (let j = n - 1; j >= 0; j--) {
      row[j] = a[i] === b[j] ? (nextRow[j + 1] ?? 0) + 1 : Math.max(nextRow[j] ?? 0, row[j + 1] ?? 0);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ kind: 'equal', text: a[i] ?? '' });
      i++; j++;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      out.push({ kind: 'delete', text: a[i] ?? '' });
      i++;
    } else {
      out.push({ kind: 'insert', text: b[j] ?? '' });
      j++;
    }
  }
  while (i < m) { out.push({ kind: 'delete', text: a[i++] ?? '' }); }
  while (j < n) { out.push({ kind: 'insert', text: b[j++] ?? '' }); }
  return out;
}

export interface DiffSummary {
  readonly added: number;
  readonly removed: number;
  readonly unchanged: number;
}

export function summarizeDiff(lines: readonly DiffLine[]): DiffSummary {
  let added = 0;
  let removed = 0;
  let unchanged = 0;
  for (const line of lines) {
    if (line.kind === 'insert') added++;
    else if (line.kind === 'delete') removed++;
    else unchanged++;
  }
  return { added, removed, unchanged };
}
