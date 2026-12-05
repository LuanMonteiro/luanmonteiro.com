import type { Collection } from '@luanmonteiro/contract-api';
import { COLLECTIONS } from '@luanmonteiro/contract-api';
import { z } from 'zod';
import { contentUrl, defaultLocale, publicRoutes } from './routes';

const contentImageSchema = z.strictObject({
  image: z.string().min(1),
  alt: z.string().trim().min(1),
  ratio: z.enum(['landscape', 'square', 'portrait']),
  caption: z.string().optional(),
  credit: z.string().optional(),
  illustrative: z.boolean().optional(),
});

const contentEntrySchema = z.strictObject({
  id: z.string().regex(/^(publications|projects|ventures|resources|pages)\/[a-z0-9]+(?:-[a-z0-9]+)*$/),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().min(1),
  collection: z.enum(COLLECTIONS),
  collectionLabel: z.string().min(1),
  href: z.string().startsWith('/'),
  description: z.string().min(1),
  date: z.string().optional(),
  status: z.string().optional(),
  image: z.string().min(1).optional(),
  imageAlt: z.string().trim().min(1).optional(),
  rateable: z.boolean().optional(),
  cover: contentImageSchema.optional(),
  gallery: z.array(contentImageSchema).optional(),
  repository: z.url().optional(),
  projects: z.array(z.string().regex(/^(publications|projects|ventures|resources|pages)\/[a-z0-9]+(?:-[a-z0-9]+)*$/)).optional(),
  subjects: z.array(z.strictObject({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    label: z.string().trim().min(1),
  })).optional(),
});

export type ContentImage = z.infer<typeof contentImageSchema>;
export type ContentEntry = z.infer<typeof contentEntrySchema>;

const rawContentEntries = {
  publications: [
    {
      id: 'publications/otcc-001',
      slug: 'otcc-001',
      title: 'Investigação técnica OTCC 001',
      collection: 'publications',
      collectionLabel: 'Investigação técnica',
      href: contentUrl('publications', 'otcc-001'),
      description: 'A página editorial está pronta para receber o texto e os registros da investigação.',
      date: 'Data não informada',
      status: 'Conteúdo ilustrativo',
      projects: ['projects/operon-task-community-edition'],
      cover: {
        image: '/images/otcc-cover.svg',
        alt: 'Capa gráfica ilustrativa para a investigação OTCC 001; não contém resultados técnicos.',
        ratio: 'landscape',
        illustrative: true,
      },
    },
  ] satisfies ContentEntry[],
  projects: [
    {
      id: 'projects/operon-task-community-edition',
      slug: 'operon-task-community-edition',
      title: 'Operon Task CE',
      collection: 'projects',
      collectionLabel: 'Projeto',
      href: contentUrl('projects', 'operon-task-community-edition'),
      description: 'Página de apresentação preparada para receber a descrição e os materiais do projeto.',
      date: 'Situação não informada',
      status: 'Descrição pendente',
      cover: {
        image: '/images/operon-cover.svg',
        alt: 'Capa gráfica demonstrativa; não representa uma captura ou funcionalidade do Operon Task CE.',
        ratio: 'landscape',
        illustrative: true,
      },
    },
    {
      id: 'projects/luanmonteiro-com',
      slug: 'luanmonteiro-com',
      title: 'luanmonteiro.com',
      collection: 'projects',
      collectionLabel: 'Projeto do site',
      href: contentUrl('projects', 'luanmonteiro-com'),
      description: 'Projeto para documentar publicamente a arquitetura, a construção e a evolução deste site.',
      status: 'Documentação em evolução',
      repository: 'https://github.com/LuanMonteiro/luanmonteiro.com',
    },
  ] satisfies ContentEntry[],
  ventures: [] satisfies ContentEntry[],
  resources: [] satisfies ContentEntry[],
  pages: [] satisfies ContentEntry[],
};

const contentEntriesSchema = z.record(z.enum(COLLECTIONS), z.array(contentEntrySchema));
export const contentEntries = contentEntriesSchema.parse(rawContentEntries) as Record<Collection, ContentEntry[]>;
export const allEntries: ContentEntry[] = Object.values(contentEntries).flat();
const contentIds = new Set(allEntries.map(({ id }) => id));

const reservedPageSlugs = new Set([
  ...Object.values(publicRoutes[defaultLocale].collections).filter(Boolean),
  ...Object.values(publicRoutes[defaultLocale].system),
  'api', 'rss.xml', 'sitemap.xml', 'sitemap-index.xml', 'llms.txt', 'robots.txt',
]);
const localeSlugPattern = /^[a-z]{2}(?:-[a-z]{2,4})?$/i;

for (const entry of allEntries) {
  if (entry.id !== `${entry.collection}/${entry.slug}` || entry.href !== contentUrl(entry.collection, entry.slug)) {
    throw new Error(`Identificador ou rota pública incompatível: ${entry.id}`);
  }
  if (Boolean(entry.image) !== Boolean(entry.imageAlt)) {
    throw new Error(`A imagem de compartilhamento precisa de texto alternativo: ${entry.id}`);
  }
  if (localeSlugPattern.test(entry.slug) || (entry.collection === 'pages' && reservedPageSlugs.has(entry.slug))) {
    throw new Error(`Slug reservado para página: ${entry.slug}`);
  }
  for (const reference of entry.projects ?? []) {
    if (!contentIds.has(reference)) throw new Error(`Referência de projeto inexistente em ${entry.id}: ${reference}`);
  }
}
