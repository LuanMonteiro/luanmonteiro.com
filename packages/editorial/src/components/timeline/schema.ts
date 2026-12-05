import { z } from 'zod';

export const timelineSchema = z.array(z.object({
  data: z.string().regex(/^\d{4}(-\d{2}){0,2}$/),
  titulo: z.string().min(1),
  texto: z.string().min(1),
}).strict()).min(1);

export type TimelineProperties = z.infer<typeof timelineSchema>[number];
