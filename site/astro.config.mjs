import { DEFAULT_LOCALE } from '@luanmonteiro/contract-api';
import { defineConfig } from 'astro/config';
import { cpSync, createReadStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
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
const astroBinary = path.join(siteRoot, 'node_modules', '.bin', 'astro');
const pagefindBinary = path.join(siteRoot, 'node_modules', '.bin', 'pagefind');
const systemPageEntrypoints = {
  search: './src/templates/search.astro',
  openSource: './src/templates/open-source.astro',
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

function runLocalCommand(command, args, timeoutMs = 120_000) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: siteRoot, env: process.env, stdio: 'ignore' });
    const timer = setTimeout(() => child.kill('SIGTERM'), timeoutMs);
    child.once('error', (error) => { clearTimeout(timer); reject(error); });
    child.once('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`Local indexing command exited with code ${code ?? 'unknown'}.`));
    });
  });
}

const pagefindMediaTypes = {
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm', '.pf_filter': 'application/octet-stream', '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream', '.pf_meta': 'application/octet-stream',
};

const localPagefindIndex = {
  name: 'local-pagefind-index',
  async configureServer(server) {
    if (!process.argv.includes('dev')) return;
    const buildDirectory = path.join(siteRoot, 'dist');
    mkdirSync(buildDirectory, { recursive: true });
    const temporaryRoot = mkdtempSync(path.join(buildDirectory, '.local-pagefind-'));
    let activeIndexDirectory;
    let building = false;
    let rebuildRequested = false;
    let rebuildTimer;

    const buildIndex = async () => {
      if (building) { rebuildRequested = true; return; }
      building = true;
      try {
        do {
          rebuildRequested = false;
          const outputDirectory = mkdtempSync(path.join(temporaryRoot, 'snapshot-'));
          await runLocalCommand(astroBinary, ['build', '--devOutput', '--force', '--outDir', outputDirectory]);
          await runLocalCommand(pagefindBinary, ['--site', outputDirectory, '--quiet']);
          const previousIndexDirectory = activeIndexDirectory;
          activeIndexDirectory = path.join(outputDirectory, 'pagefind');
          if (previousIndexDirectory) rmSync(path.dirname(previousIndexDirectory), { recursive: true, force: true });
          if (previousIndexDirectory) server.ws.send({ type: 'full-reload' });
        } while (rebuildRequested);
      } catch {
        server.config.logger.error('Pagefind local index could not be generated.');
      } finally {
        building = false;
      }
    };

    server.middlewares.use((request, response, next) => {
      let pathname;
      try { pathname = new URL(request.url ?? '/', 'http://localhost').pathname; } catch { return next(); }
      if (!pathname.startsWith('/pagefind/')) return next();
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405, { allow: 'GET, HEAD' });
        response.end();
        return;
      }
      if (!activeIndexDirectory) {
        response.writeHead(503, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '2' });
        response.end('Pagefind index is not available.');
        return;
      }
      let relativePath;
      try { relativePath = pathname.slice('/pagefind/'.length).split('/').map(decodeURIComponent); } catch { relativePath = []; }
      const target = path.resolve(activeIndexDirectory, ...relativePath);
      if (!relativePath.length || !target.startsWith(`${path.resolve(activeIndexDirectory)}${path.sep}`)) {
        response.writeHead(404);
        response.end();
        return;
      }
      try {
        if (!statSync(target).isFile()) { response.writeHead(404); response.end(); return; }
        response.writeHead(200, {
          'content-type': pagefindMediaTypes[path.extname(target)] ?? 'application/octet-stream',
          'cache-control': 'no-store',
        });
        if (request.method === 'HEAD') { response.end(); return; }
        createReadStream(target).pipe(response);
      } catch { response.writeHead(404); response.end(); }
    });

    server.watcher.add(contentRoot);
    server.watcher.on('all', (_event, filename) => {
      const absolute = path.resolve(filename);
      if (!absolute.startsWith(`${contentRoot}${path.sep}`) || !/\.(?:md|mdx)$/i.test(absolute)) return;
      clearTimeout(rebuildTimer);
      rebuildTimer = setTimeout(() => { void buildIndex(); }, 700);
    });
    server.httpServer?.once('close', () => {
      clearTimeout(rebuildTimer);
      rmSync(temporaryRoot, { recursive: true, force: true });
    });
    await buildIndex();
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
    plugins: [localEditorialMedia, localPagefindIndex],
    server: { fs: { allow: [repositoryRoot, contentRoot] } },
    ssr: { noExternal: ['@luanmonteiro/editorial'] },
  },
});
