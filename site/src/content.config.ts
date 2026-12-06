import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, readdirSync } from 'node:fs';
import {
  publicationSchema, projectSchema, businessSchema, pageSchema,
  homeSchema, navigationSchema, areasSchema,
  parseEditorialYaml,
} from '@luanmonteiro/editorial';

const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const contentRoot = resolve(repositoryRoot, process.env.CONTENT_DIR ?? 'content');
const homePath = resolve(contentRoot, 'home.yaml');
const navigationPath = resolve(contentRoot, 'navigation.yaml');
const areasPath = resolve(contentRoot, 'areas.yaml');
const fallbackHomePath = fileURLToPath(new URL('./data/default-home.yaml', import.meta.url));
const fallbackNavigationPath = fileURLToPath(new URL('./data/default-navigation.yaml', import.meta.url));
const fallbackAreasPath = fileURLToPath(new URL('./data/default-areas.yaml', import.meta.url));
const contentPattern = ['**/*.md', '**/*.mdx', '!**/README.md', '!**/_*/**', '!**/__*/**'];

function hasEditorialFiles(directory: string): boolean {
  if (!existsSync(directory)) return false;
  for (const item of readdirSync(directory, { withFileTypes: true })) {
    if (item.name.startsWith('_') || item.name.startsWith('.') || item.name.toLowerCase() === 'readme.md') continue;
    const absolute = resolve(directory, item.name);
    if (item.isDirectory() && ['images', 'data', 'files'].includes(item.name)) continue;
    if (item.isDirectory() && hasEditorialFiles(absolute)) return true;
    if (item.isFile() && /\.(?:md|mdx)$/i.test(item.name)) return true;
  }
  return false;
}

const collection = (name: string, schema: Parameters<typeof defineCollection>[0]['schema']) => {
  const base = resolve(contentRoot, name);
  const markdownLoader = glob({ pattern: contentPattern, base });
  let watchingEmptyCollection = false;
  const loader = {
    name: `editorial-${name}`,
    async load(context: Parameters<typeof markdownLoader.load>[0]) {
      if (!hasEditorialFiles(base)) {
        context.store.clear();
        context.watcher?.add(existsSync(base) ? base : contentRoot);
        if (context.watcher && !watchingEmptyCollection) {
          watchingEmptyCollection = true;
          const onNewMarkdown = (file: string) => {
            if (!file.startsWith(`${base}/`) || !/\.(?:md|mdx)$/i.test(file) || /(?:^|\/)README\.md$/i.test(file)) return;
            watchingEmptyCollection = false;
            context.watcher?.off('add', onNewMarkdown);
            void markdownLoader.load(context);
          };
          context.watcher.on('add', onNewMarkdown);
        }
        return;
      }
      if (watchingEmptyCollection) watchingEmptyCollection = false;
      await markdownLoader.load(context);
    },
  };
  return defineCollection({ loader, schema });
};

export const collections = {
  publications: collection('publications', publicationSchema),
  projects: collection('projects', projectSchema),
  business: collection('business', businessSchema),
  pages: collection('pages', pageSchema),
  editorialHome: defineCollection({ loader: file(existsSync(homePath) ? homePath : fallbackHomePath, { parser: (source) => existsSync(homePath) ? ({ home: parseEditorialYaml(source) }) : parseEditorialYaml(source) }), schema: homeSchema }),
  editorialNavigation: defineCollection({ loader: file(existsSync(navigationPath) ? navigationPath : fallbackNavigationPath, { parser: (source) => existsSync(navigationPath) ? ({ navigation: parseEditorialYaml(source) }) : parseEditorialYaml(source) }), schema: navigationSchema }),
  editorialAreas: defineCollection({ loader: file(existsSync(areasPath) ? areasPath : fallbackAreasPath, { parser: (source) => existsSync(areasPath) ? ({ areas: parseEditorialYaml(source) }) : parseEditorialYaml(source) }), schema: areasSchema }),
};
