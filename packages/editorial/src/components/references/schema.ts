import { z } from 'zod';

export const referencesSchema = z.array(z.object({
  titulo: z.string().min(1),
  url: z.string().url().optional(),
  publicacao: z.string().optional(),
}).strict()).min(1);

export type ReferenceProperties = z.infer<typeof referencesSchema>[number];
