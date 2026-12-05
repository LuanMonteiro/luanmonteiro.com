import { defineConfig } from 'astro/config';
import { existsSync, mkdirSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import publicRoutes from './src/data/public-routes.json' with { type: 'json' };

const collectionSegments = Object.values(publicRoutes['pt-BR'].collections).filter(Boolean);

const collectionIndexOutput = {
  name: 'collection-index-output',
  hooks: {
    'astro:build:done': ({ dir }) => {
      for (const segment of collectionSegments) {
        const source = fileURLToPath(new URL(`${segment}.html`, dir));
        if (!existsSync(source)) continue;
        const target = fileURLToPath(new URL(`${segment}/index.html`, dir));
        mkdirSync(fileURLToPath(new URL(`${segment}/`, dir)), { recursive: true });
        renameSync(source, target);
      }
    },
  },
};

export default defineConfig({
  site: 'https://luanmonteiro.com',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [collectionIndexOutput],
  vite: {
    ssr: {
      noExternal: ['@luanmonteiro/editorial'],
    },
  },
});
