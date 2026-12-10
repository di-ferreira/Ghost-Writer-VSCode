import { z } from 'zod';

export const VIEW_IDS = ['writer', 'agents', 'models', 'context'] as const;
export const viewIdSchema = z.enum(VIEW_IDS);
export type ViewId = z.infer<typeof viewIdSchema>;

export const webviewMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ready') }),
  z.object({ type: z.literal('requestState'), view: viewIdSchema }),
  z.object({ type: z.literal('testConnection') }),
]);
export type WebviewMessage = z.infer<typeof webviewMessageSchema>;

export const connectionModelSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  contextLength: z.union([z.number(), z.literal(null)]),
});
export type ConnectionModel = z.infer<typeof connectionModelSchema>;

export const hostMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('state'),
    view: viewIdSchema,
    schemaVersion: z.number().int().positive(),
  }),
  z.object({ type: z.literal('error'), message: z.string().min(1) }),
  z.object({
    type: z.literal('connectionResult'),
    ok: z.boolean(),
    latencyMs: z.number(),
    message: z.string(),
    models: z.array(connectionModelSchema),
  }),
]);
export type HostMessage = z.infer<typeof hostMessageSchema>;

export type ParseResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: string };

function formatZodIssues(issues: z.ZodError['issues']): string {
  return issues
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : '(raiz)';
      return `${path}: ${issue.message}`;
    })
    .join('; ');
}

export function parseWebviewMessage(raw: unknown): ParseResult<WebviewMessage> {
  const result = webviewMessageSchema.safeParse(raw);
  if (result.success) {
    return { ok: true, value: result.data };
  }
  return { ok: false, error: formatZodIssues(result.error.issues) };
}

export function parseHostMessage(raw: unknown): ParseResult<HostMessage> {
  const result = hostMessageSchema.safeParse(raw);
  if (result.success) {
    return { ok: true, value: result.data };
  }
  return { ok: false, error: formatZodIssues(result.error.issues) };
}

export function serializeHostMessage(message: HostMessage): string {
  hostMessageSchema.parse(message);
  return JSON.stringify(message);
}
