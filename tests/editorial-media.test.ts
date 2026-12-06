import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test } from 'bun:test';
import { createEditorialMediaMiddleware, resolveEditorialMedia } from '../site/editorial-media.mjs';

const contentRoot = mkdtempSync(path.join(tmpdir(), 'editorial-media-'));
const routes = {
  collections: {
    publications: 'publicacoes',
    projects: 'projetos',
    ventures: 'empreendimentos',
    pages: '',
  },
  packageDirectories: { files: 'arquivos', data: 'dados' },
};
const nestedCover = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 2"><title>Capa aninhada</title></svg>';
const topCover = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 2"><title>Capa direta</title></svg>';

mkdirSync(path.join(contentRoot, 'publications', 'serie', 'primeira-parte', 'images'), { recursive: true });
mkdirSync(path.join(contentRoot, 'publications', 'otcc-001', 'images'), { recursive: true });
mkdirSync(path.join(contentRoot, 'publications', 'otcc-001', 'files'), { recursive: true });
writeFileSync(path.join(contentRoot, 'publications', 'serie', 'primeira-parte', 'images', 'capa.svg'), nestedCover);
writeFileSync(path.join(contentRoot, 'publications', 'otcc-001', 'images', 'capa.svg'), topCover);
writeFileSync(path.join(contentRoot, 'publications', 'otcc-001', 'files', 'nota.txt'), 'anexo');

afterAll(() => rmSync(contentRoot, { recursive: true, force: true }));

describe('mídia editorial no mesmo caminho do servidor de desenvolvimento', () => {
  test('resolve capa aninhada, capa direta e rejeita saída do pacote', () => {
    const nested = resolveEditorialMedia(contentRoot, routes, '/publicacoes/primeira-parte/images/capa.svg');
    const direct = resolveEditorialMedia(contentRoot, routes, '/publicacoes/otcc-001/images/capa.svg');
    expect(nested && readFileSync(nested, 'utf8')).toBe(nestedCover);
    expect(direct && readFileSync(direct, 'utf8')).toBe(topCover);
    expect(resolveEditorialMedia(contentRoot, routes, '/publicacoes/otcc-001/images/../files/nota.txt')).toBeUndefined();
    expect(resolveEditorialMedia(contentRoot, routes, '/publicacoes/otcc-001/arquivos/nota.txt')).toContain('nota.txt');
    expect(resolveEditorialMedia(contentRoot, routes, '/recursos/algo/images/capa.svg')).toBeUndefined();
  });

  test('entrega os bytes da capa por HTTP, com o tipo da imagem', async () => {
    const middleware = createEditorialMediaMiddleware(contentRoot, routes);
    const server = createServer((request, response) => {
      middleware(request, response, () => {
        response.statusCode = 404;
        response.end('missing');
      });
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    try {
      const response = await fetch(`http://127.0.0.1:${port}/publicacoes/primeira-parte/images/capa.svg`);
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('image/svg+xml; charset=utf-8');
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(await response.text()).toBe(nestedCover);
      const missing = await fetch(`http://127.0.0.1:${port}/publicacoes/ausente/images/capa.svg`);
      expect(missing.status).toBe(404);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  });

  test('o servidor de desenvolvimento usa este resolvedor', () => {
    const config = readFileSync(path.join(import.meta.dirname, '../site/astro.config.mjs'), 'utf8');
    expect(config).toContain('createEditorialMediaMiddleware');
  });
});
