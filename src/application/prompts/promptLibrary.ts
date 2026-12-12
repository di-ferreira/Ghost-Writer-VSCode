export interface PromptTemplate {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly template: string;
  readonly variables: readonly string[];
}

export function extractPromptVariables(template: string): string[] {
  const out = new Set<string>();
  for (const m of template.matchAll(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g)) {
    if (m[1]) out.add(m[1]);
  }
  return [...out];
}

export function renderPromptTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_m, key: string) => vars[key] ?? '');
}

export function createPromptTemplate(input: { id: string; name: string; description?: string; template: string }): PromptTemplate {
  const name = input.name.trim();
  if (!name) throw new Error('Nome do prompt é obrigatório.');
  if (!input.id.trim()) throw new Error('ID do prompt é obrigatório.');
  return {
    id: input.id.trim(),
    name,
    description: (input.description ?? '').trim(),
    template: input.template,
    variables: extractPromptVariables(input.template),
  };
}
