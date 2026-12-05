import { z } from 'zod';

export const metricsSchema = z.array(z.object({
  rotulo: z.string().min(1),
  valor: z.string().min(1),
  contexto: z.string().optional(),
}).strict()).min(1).max(4);

export type MetricProperties = z.infer<typeof metricsSchema>[number];
