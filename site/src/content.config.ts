import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import {
  publicationSchema, projectSchema, ventureSchema, resourceSchema, pageSchema,
  homeSchema, navigationSchema,
  parseEditorialYaml,
} from '@luanmonteiro/editorial';

const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const contentRoot = resolve(repositoryRoot, process.env.CONTENT_DIR ?? 'content');
const homePath = resolve(contentRoot, 'home.yaml');
const navigationPath = resolve(contentRoot, 'navigation.yaml');
const fallbackHomePath = fileURLToPath(new URL('./data/default-home.yaml', import.meta.url));
const fallbackNavigationPath = fileURLToPath(new URL('./data/default-navigation.yaml', import.meta.url));
const collection = (name: string, schema: Parameters<typeof defineCollection>[0]['schema']) =>
  defineCollection({ loader: glob({ pattern: ['**/*.md', '**/*.mdx', '!**/README.md', '!**/_*/**', '!**/__*/**'], base: resolve(contentRoot, name) }), schema });

export const collections = {
  publications: collection('publications', publicationSchema),
  projects: collection('projects', projectSchema),
  ventures: collection('ventures', ventureSchema),
  resources: collection('resources', resourceSchema),
  pages: collection('pages', pageSchema),
  editorialHome: defineCollection({ loader: file(existsSync(homePath) ? homePath : fallbackHomePath, { parser: (source) => existsSync(homePath) ? ({ home: parseEditorialYaml(source) }) : parseEditorialYaml(source) }), schema: homeSchema }),
  editorialNavigation: defineCollection({ loader: file(existsSync(navigationPath) ? navigationPath : fallbackNavigationPath, { parser: (source) => existsSync(navigationPath) ? ({ navigation: parseEditorialYaml(source) }) : parseEditorialYaml(source) }), schema: navigationSchema }),
};
