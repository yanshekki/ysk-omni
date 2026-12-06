import { z } from 'zod';

export const createEmbeddingsSchema = z.object({
  model: z.string().min(1).max(128).optional().default('echo'),
  input: z.union([
    z.string().min(1).max(65_536),
    z.array(z.string().max(65_536)).min(1).max(128),
  ]),
  encoding_format: z.enum(['float', 'base64']).optional().default('float'),
  dimensions: z.number().int().min(8).max(4096).optional(),
  user: z.string().max(128).optional(),
});

export type CreateEmbeddingsDto = z.infer<typeof createEmbeddingsSchema>;
