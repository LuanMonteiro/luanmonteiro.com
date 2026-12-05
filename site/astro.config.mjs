import { defineConfig } from 'astro/config';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const localModules = new URL('./node_modules/', import.meta.url);
const sharedModules = new URL('../node_modules/', import.meta.url);
const moduleRoot = fileURLToPath(existsSync(localModules) ? localModules : sharedModules);
const packageNames = ['hastscript', 'rehype-stringify', 'remark-gfm', 'remark-parse', 'remark-rehype', 'shiki', 'unified', 'yaml', 'zod'];

export default defineConfig({
  output: 'static',
  trailingSlash: 'always',
  vite: {
    ssr: {
      noExternal: packageNames,
    },
    resolve: {
      alias: packageNames.map((name) => ({
        find: new RegExp(`^${name}$`),
        replacement: `${moduleRoot}${name}`,
      })),
    },
  },
});
