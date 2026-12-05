import { metricsSchema } from './metrics/schema';
import { renderMetrics } from './metrics/render';
import { timelineSchema } from './timeline/schema';
import { renderTimeline } from './timeline/render';
import { referencesSchema } from './references/schema';
import { renderReferences } from './references/render';
import { figureSchema } from './figure/schema';
import { renderFigure } from './figure/render';

export const catalogRegistry = {
  metrics: { schema: metricsSchema, render: renderMetrics, description: 'Apresenta um conjunto pequeno de valores e seus contextos.' },
  timeline: { schema: timelineSchema, render: renderTimeline, description: 'Organiza acontecimentos em ordem cronológica.' },
  references: { schema: referencesSchema, render: renderReferences, description: 'Lista fontes citadas no conteúdo.' },
  figure: { schema: figureSchema, render: renderFigure, description: 'Apresenta uma imagem com legenda e recursos de acessibilidade.' },
} as const;

export type CatalogComponentName = keyof typeof catalogRegistry;
