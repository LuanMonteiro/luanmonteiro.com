import { defineConfig } from 'astro/config';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import publicRoutes from './src/data/public-routes.json' with { type: 'json' };

const siteRoot = fileURLToPath(new URL('.', import.meta.url));
const repositoryRoot = path.resolve(siteRoot, '..');
const contentRoot = path.resolve(repositoryRoot, process.env.CONTENT_DIR ?? 'content');
const collectionRoutes = publicRoutes['pt-BR'].collections;
const ignored = new Set(['README.md']);

function copyPackageAssets(outputDirectory) {
  const copyTree = (collection, directory, inheritedDraft = false) => {
    if (!existsSync(directory)) return;
    for (const item of readdirSync(directory, { withFileTypes: true })) {
      if (!item.isDirectory() || item.name.startsWith('_') || item.name.startsWith('.')) continue;
      const packageDir = path.join(directory, item.name);
      const indexFile = ['index.md', 'index.mdx'].map((file) => path.join(packageDir, file)).find(existsSync);
      const draft = inheritedDraft || (indexFile ? /^draft:\s*true\s*$/m.test(readFileSync(indexFile, 'utf8').split('---').slice(1, 2)[0] ?? '') : false);
      if (!draft && indexFile) {
        const publicSegment = collectionRoutes[collection];
        const baseUrl = path.posix.join(publicSegment, item.name);
        for (const [directoryName, urlName] of [['images', 'images'], ['files', 'arquivos'], ['data', 'dados']]) {
          const source = path.join(packageDir, directoryName);
          if (!existsSync(source)) continue;
          const target = path.join(outputDirectory, baseUrl, urlName);
          mkdirSync(target, { recursive: true });
          cpSync(source, target, { recursive: true, filter: (sourcePath) => !ignored.has(path.basename(sourcePath)) });
        }
      }
      copyTree(collection, packageDir, draft);
    }
  };
  for (const collection of Object.keys(collectionRoutes)) copyTree(collection, path.join(contentRoot, collection));
}

const collectionSegments = Object.values(collectionRoutes).filter(Boolean);
const editorialOutput = {
  name: 'editorial-output',
  hooks: {
    'astro:build:done': ({ dir }) => {
      for (const segment of collectionSegments) {
        const source = fileURLToPath(new URL(`${segment}.html`, dir));
        if (!existsSync(source)) continue;
        const target = fileURLToPath(new URL(`${segment}/index.html`, dir));
        mkdirSync(path.dirname(target), { recursive: true });
        renameSync(source, target);
      }
      copyPackageAssets(fileURLToPath(dir));
    },
  },
};

export default defineConfig({
  site: 'https://luanmonteiro.com',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [editorialOutput],
  vite: {
    server: { fs: { allow: [repositoryRoot, contentRoot] } },
    ssr: { noExternal: ['@luanmonteiro/editorial'] },
  },
});
