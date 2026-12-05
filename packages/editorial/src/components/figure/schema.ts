import { z } from 'zod';

export const figureSchema = z.object({
  imagem: z.string().min(1),
  alt: z.string().min(1),
  legenda: z.string().min(1),
  credito: z.string().optional(),
  descricao_longa: z.string().optional(),
  largura: z.enum(['texto', 'larga', 'total']).default('texto'),
}).strict();

export type FigureProperties = z.infer<typeof figureSchema>;
