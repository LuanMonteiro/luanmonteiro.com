import { z } from 'zod';

export const metricsSchema = z.array(z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  context: z.string().optional(),
}).strict()).min(1).max(4);

export type MetricProperties = z.infer<typeof metricsSchema>[number];
