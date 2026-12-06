import { z } from 'zod';
import { parse } from 'yaml';

export const parseEditorialYaml = (source: string) => parse(source);

const mediaSchema = z.strictObject({
  image: z.string().min(1),
  alt: z.string().trim().min(1),
  caption: z.string().optional(),
  credit: z.string().optional(),
});

const common = {
  title: z.string().trim().min(1, 'O campo title não pode ficar vazio.'),
  description: z.string().trim().min(1).optional(),
  date: z.coerce.date().optional(),
  updated: z.coerce.date().optional(),
  draft: z.boolean().default(false),
  layout: z.enum(['editorial', 'technical', 'project', 'freeform']).optional(),
  subjects: z.array(z.string().trim().min(1)).optional(),
  related: z.array(z.string().regex(/^(publications|projects|business|pages)\/[a-z0-9]+(?:-[a-z0-9]+)*$/)).optional(),
  openSource: z.boolean().optional(),
  repository: z.url().optional(),
  license: z.string().trim().min(1).optional(),
  cover: mediaSchema.optional(),
  gallery: z.array(mediaSchema).optional(),
  image: z.string().min(1).optional(),
  imageAlt: z.string().trim().min(1).optional(),
};

export const publicationSchema = z.strictObject({
  ...common,
  type: z.enum(['article', 'investigation', 'documentation', 'note']).optional(),
  rateable: z.boolean().default(true),
  order: z.number().int().optional(),
});

export const projectSchema = z.strictObject({
  ...common,
  status: z.enum(['planned', 'active', 'paused', 'ended']).optional(),
  website: z.url().optional(),
});

const contactChannelSchema = z.strictObject({
  label: z.string().trim().min(1, 'O canal de contato precisa de um rótulo.'),
  url: z.string().trim().min(1).refine(isContactChannelUrl, 'A URL do canal precisa usar http, https ou mailto.'),
  group: z.enum(['direct', 'distribution']),
});

function isContactChannelUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.hostname.length > 0;
    return url.protocol === 'mailto:' && url.pathname.includes('@');
  } catch {
    return false;
  }
}

export const businessSchema = z.strictObject({ ...common, website: z.url().optional(), founded: z.union([z.string(), z.number()]).optional() });
export const pageSchema = z.strictObject({
  ...common,
  purpose: z.enum(['contact']).optional(),
  channels: z.array(contactChannelSchema).optional(),
}).superRefine((data, context) => {
  if (data.channels?.length && data.purpose !== 'contact') {
    context.addIssue({
      code: 'custom',
      message: 'channels só pode ser usado quando purpose é contact.',
      path: ['channels'],
    });
  }
});

export const homeSchema = z.strictObject({
  intro: z.string().optional(),
  highlights: z.array(z.strictObject({ ref: z.string(), label: z.string().optional() })).optional(),
});
export const navigationSchema = z.strictObject({
  about: z.array(z.strictObject({ ref: z.string(), label: z.string().optional() })).optional(),
});
export const areasSchema = z.strictObject({
  publications: z.string().trim().min(1).optional(),
  projects: z.string().trim().min(1).optional(),
  business: z.string().trim().min(1).optional(),
  openSource: z.string().trim().min(1).optional(),
  subjects: z.string().trim().min(1).optional(),
});

export type EditorialCollection = 'publications' | 'projects' | 'business' | 'pages';
export type EditorialData = z.infer<typeof publicationSchema | typeof projectSchema | typeof businessSchema | typeof pageSchema>;
