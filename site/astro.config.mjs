import { DEFAULT_LOCALE } from '@luanmonteiro/contract-api';
import { defineConfig } from 'astro/config';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import publicRoutes from './src/data/public-routes.json' with { type: 'json' };

const siteRoot = fileURLToPath(new URL('.', import.meta.url));
const repositoryRoot = path.resolve(siteRoot, '..');
const contentRoot = path.resolve(repositoryRoot, process.env.CONTENT_DIR ?? 'content');
const localeRoutes = publicRoutes[DEFAULT_LOCALE];
const collectionRoutes = localeRoutes.collections;
const packageDirectories = localeRoutes.packageDirectories;
const publicMediaNames = { images: 'images', files: packageDirectories.files, data: packageDirectories.data };
const publicMediaSegments = new Set(Object.values(publicMediaNames));
const ignored = new Set(['README.md']);
const systemPageEntrypoints = {
  search: './src/templates/search.astro',
  privacy: './src/templates/privacy.astro',
  newsletter: './src/templates/newsletter-form.astro',
  newsletterCheckEmail: './src/templates/newsletter-check-email.astro',
  newsletterConfirm: './src/templates/newsletter-confirm.astro',
  newsletterUnsubscribe: './src/templates/newsletter-unsubscribe.astro',
};

function technicalMediaFolder(publicSegment) {
  if (publicSegment === packageDirectories.files) return 'files';
  if (publicSegment === packageDirectories.data) return 'data';
  return 'images';
}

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
        for (const [directoryName, urlName] of Object.entries(publicMediaNames)) {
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

const mediaTypes = {
  '.avif': 'image/avif', '.csv': 'text/csv; charset=utf-8', '.gif': 'image/gif', '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg', '.json': 'application/json; charset=utf-8', '.pdf': 'application/pdf', '.png': 'image/png',
  '.svg': 'image/svg+xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.webp': 'image/webp',
};
const localEditorialMedia = {
  name: 'local-editorial-media',
  configureServer(server) {
    server.watcher.add(contentRoot);
    server.middlewares.use((request, response, next) => {
      const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
      const parts = pathname.split('/').filter(Boolean);
      const matchedCollection = Object.entries(collectionRoutes).find(([, segment]) => segment && segment === parts[0]);
      const collection = matchedCollection?.[0] ?? (publicMediaSegments.has(parts[1]) ? 'pages' : undefined);
      const packageIndex = matchedCollection ? 1 : 0;
      const mediaIndex = packageIndex + 1;
      if (!collection || parts.length <= mediaIndex + 1 || !publicMediaSegments.has(parts[mediaIndex])) return next();
      let relativeMedia;
      try { relativeMedia = parts.slice(mediaIndex + 1).map(decodeURIComponent); } catch { return next(); }
      const folder = technicalMediaFolder(parts[mediaIndex]);
      const packageDirectory = path.resolve(contentRoot, collection, parts[packageIndex]);
      const target = path.resolve(packageDirectory, folder, ...relativeMedia);
      if (!target.startsWith(`${path.resolve(packageDirectory)}${path.sep}`)) return next();
      try {
        if (!statSync(target).isFile()) return next();
        response.setHeader('content-type', mediaTypes[path.extname(target).toLowerCase()] ?? 'application/octet-stream');
        response.setHeader('cache-control', 'no-store');
        response.end(readFileSync(target));
      } catch { next(); }
    });
  },
};

export default defineConfig({
  site: 'https://luanmonteiro.com',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [
    {
      name: 'public-system-routes',
      hooks: {
        'astro:config:setup'({ injectRoute }) {
          for (const [key, entrypoint] of Object.entries(systemPageEntrypoints)) {
            const pattern = localeRoutes.system[key];
            if (!pattern) throw new Error(`Missing public route for system page ${key}.`);
            injectRoute({ pattern: `/${pattern}`, entrypoint, prerender: true });
          }
        },
      },
    },
    editorialOutput,
  ],
  vite: {
    plugins: [localEditorialMedia],
    server: { fs: { allow: [repositoryRoot, contentRoot] } },
    ssr: { noExternal: ['@luanmonteiro/editorial'] },
  },
});
