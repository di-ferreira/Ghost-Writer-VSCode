/**
 * Redação de segredos em texto antes de log/UI.
 *
 * Função pura: não lança, não depende de VS Code. Cobre padrões comuns
 * de credenciais que podem vazar em mensagens de erro de provedores HTTP.
 */

const REDACTED = '[REDACTED]';

/** Redige padrões de segredo em uma string. */
export function redactSecrets(value: string): string {
  let out = value;
  // Authorization: Bearer <token> / Basic <token>
  out = out.replace(/\b(Bearer|Basic)\s+[A-Za-z0-9\-._~+/]+=*/gi, '$1 [REDACTED]');
  // apiKey/token/secret/password/authorization: value (preserva rótulo)
  out = out.replace(
    /\b(api[_-]?key|token|secret|password|authorization)\b(\s*[:=]\s*["']?)([^\s"',;}\]]+)/gi,
    (_match: string, label: string, sep: string, val: string) => {
      if (/^(Bearer|Basic|REDACTED|\[REDACTED\])$/i.test(val)) {
        return `${label}${sep}${val}`;
      }
      return `${label}${sep}${REDACTED}`;
    },
  );
  // chaves estilo sk-...
  out = out.replace(/\bsk-[A-Za-z0-9]{8,}\b/g, REDACTED);
  return out;
}

/**
 * Normaliza caminhos absolutos em texto (stack traces) para reduzir vazamento
 * de estrutura local. Mantém apenas o segmento a partir de `src/` ou `tests/`
 * quando possível; caso contrário substitui prefixo de drive/Unix home.
 */
export function redactPaths(value: string): string {
  // Windows absolute paths
  let out = value.replace(/[A-Za-z]:\\(?:[^\s'":)\],]+\\)*/g, (match) => {
    const normalized = match.replace(/\\/g, '/');
    const srcIdx = normalized.lastIndexOf('/src/');
    if (srcIdx >= 0) return normalized.slice(srcIdx + 1);
    const testsIdx = normalized.lastIndexOf('/tests/');
    if (testsIdx >= 0) return normalized.slice(testsIdx + 1);
    return '<path>/';
  });
  // Unix absolute paths
  out = out.replace(/\/(?:[^\s'":)\],]+\/)+/g, (match) => {
    const srcIdx = match.lastIndexOf('/src/');
    if (srcIdx >= 0) return match.slice(srcIdx + 1);
    const testsIdx = match.lastIndexOf('/tests/');
    if (testsIdx >= 0) return match.slice(testsIdx + 1);
    if (match.startsWith('/home/') || match.startsWith('/Users/')) return '<path>/';
    return match;
  });
  return out;
}

/** Aplica redação de segredos e caminhos. */
export function redactSensitiveText(value: string): string {
  return redactPaths(redactSecrets(value));
}
