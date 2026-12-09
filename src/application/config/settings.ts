import { z } from 'zod';

export const logLevelSchema = z.enum(['debug', 'info', 'warn', 'error']);
export type LogLevelSetting = z.infer<typeof logLevelSchema>;

export const settingsSchema = z.object({
  llamaSwapBaseUrl: z.string().url(),
  requestTimeoutMs: z.number().int().min(1000),
  logLevel: logLevelSchema,
  chatMaxFileSizeBytes: z.number().int().min(1024),
});
export type StoryWriterSettings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: StoryWriterSettings = {
  llamaSwapBaseUrl: 'http://127.0.0.1:8080/v1',
  requestTimeoutMs: 600000,
  logLevel: 'info',
  chatMaxFileSizeBytes: 1048576,
};

export type SettingsParseResult =
  | { readonly ok: true; readonly value: StoryWriterSettings }
  | { readonly ok: false; readonly error: string; readonly value: StoryWriterSettings };

/** Converte o caminho do issue Zod em texto legível: vazio => "(raiz)", caso contrário usa pontos. */
function formatIssuePath(path: ReadonlyArray<PropertyKey>): string {
  if (path.length === 0) {
    return '(raiz)';
  }
  return path.map((part) => String(part)).join('.');
}

/**
 * Valida configurações brutas com fallback seguro: nunca lança.
 * Em falha, retorna `ok: false`, a mensagem unificada e `DEFAULT_SETTINGS`.
 */
export function parseSettings(raw: unknown): SettingsParseResult {
  const result = settingsSchema.safeParse(raw);
  if (result.success) {
    return { ok: true, value: result.data };
  }

  const error = result.error.issues
    .map((issue) => `${formatIssuePath(issue.path)}: ${issue.message}`)
    .join('; ');

  return { ok: false, error, value: DEFAULT_SETTINGS };
}
