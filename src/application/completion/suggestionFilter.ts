/**
 * Filtro de sugestões de autocomplete.
 * Módulo puro (sem VS Code).
 */

export function normalizeForComparison(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function sanitizeSuggestion(suggestion: string): string {
  let result = suggestion.trim();
  // Remove fenced code block wrappers (```lang ... ``` or ``` ... ```)
  const fenced = result.match(/^```[\w-]*\n?([\s\S]*?)\n?```$/);
  if (fenced) {
    result = (fenced[1] ?? '').trim();
  }
  return result;
}

export function isLowQualitySuggestion(suggestion: string, prefix: string): boolean {
  const trimmed = suggestion.trim();
  if (trimmed.length === 0) {
    return true;
  }

  // Só pontuação/símbolos isolados (sem letras/números)
  if (!/[\p{L}\p{N}]/u.test(trimmed)) {
    return true;
  }

  const normalizedSuggestion = normalizeForComparison(trimmed);
  const normalizedPrefix = normalizeForComparison(prefix);

  if (normalizedSuggestion.length === 0) {
    return true;
  }

  // Repete o prefixo inteiro
  if (normalizedPrefix.length > 0 && normalizedSuggestion === normalizedPrefix) {
    return true;
  }

  // Sugestão já está contida no final do prefixo (repetição)
  if (normalizedPrefix.length > 0 && normalizedPrefix.endsWith(normalizedSuggestion)) {
    return true;
  }

  // Prefixo já termina com a sugestão (caso original sem normalizar espaços internos demais)
  if (prefix.length > 0 && prefix.endsWith(trimmed)) {
    return true;
  }

  return false;
}

export function filterSuggestion(suggestion: string, prefix: string): string | null {
  const sanitized = sanitizeSuggestion(suggestion);
  if (isLowQualitySuggestion(sanitized, prefix)) {
    return null;
  }
  return sanitized;
}
