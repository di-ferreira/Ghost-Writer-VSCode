import type { LiteraryContextEntity } from '../../domain/literary-context';

export interface ContextBudget {
  readonly maxChars: number;
}

export interface ContextItem {
  readonly id: string;
  readonly kind: string;
  readonly text: string;
  readonly priority: number;
}

export interface BuiltContext {
  readonly included: readonly ContextItem[];
  readonly omitted: number;
  readonly totalChars: number;
}

export function estimateTokensFromChars(chars: number): number {
  return Math.ceil(chars / 4);
}

export function entityToContextItem(entity: LiteraryContextEntity, priority = 1): ContextItem {
  const parts = [entity.name, entity.description].filter(Boolean);
  if ('role' in entity && entity.role) parts.push(`Papel: ${entity.role}`);
  if ('term' in entity) parts.push(`Termo: ${entity.term}`);
  if ('when' in entity && entity.when) parts.push(`Quando: ${entity.when}`);
  return { id: entity.id, kind: entity.kind, text: `[${entity.kind}] ${parts.join(' — ')}`, priority };
}

export function buildContext(items: readonly ContextItem[], budget: ContextBudget): BuiltContext {
  const sorted = [...items].sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
  const included: ContextItem[] = [];
  let totalChars = 0;
  for (const item of sorted) {
    const len = item.text.length;
    if (totalChars + len > budget.maxChars) continue;
    included.push(item);
    totalChars += len;
  }
  return { included, omitted: sorted.length - included.length, totalChars };
}

export function renderContext(built: BuiltContext): string {
  return built.included.map((i) => i.text).join('\n');
}
