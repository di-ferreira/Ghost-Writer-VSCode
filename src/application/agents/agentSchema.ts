import { z } from 'zod';

export const literaryAgentSchema = z.object({
  id: z.string().min(1).regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  name: z.string().min(1),
  description: z.string(),
  instructions: z.string().min(1),
  scope: z.enum(['project', 'global']),
  modelRef: z.object({ providerId: z.string().min(1), modelId: z.string().min(1) }).optional(),
  enabledTools: z.array(z.string()),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export type LiteraryAgentParsed = z.infer<typeof literaryAgentSchema>;

export function parseLiteraryAgent(value: unknown): LiteraryAgentParsed {
  return literaryAgentSchema.parse(value);
}
