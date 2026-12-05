import { z } from 'zod';

export const figureSchema = z.object({
  image: z.string().min(1),
  alt: z.string().min(1),
  caption: z.string().min(1),
  credit: z.string().optional(),
  longDescription: z.string().optional(),
  width: z.enum(['reading', 'wide', 'full']).default('reading'),
}).strict();

export type FigureProperties = z.infer<typeof figureSchema>;
