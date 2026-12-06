import { loadEditorialIndex } from '../data/editorial';
import { defaultLocale, publicRoutes } from '../data/routes';

export const prerender = true;
const xml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export async function GET() {
  const { entries } = await loadEditorialIndex();
  const routes = new Map<string, string | undefined>([
    ['/', undefined], [`/${publicRoutes[defaultLocale].system.editorialCatalog}`, undefined],
    [`/${publicRoutes[defaultLocale].system.subjects}`, undefined],
    [`/${publicRoutes[defaultLocale].system.openSource}`, undefined],
  ]);
  for (const collection of new Set(entries.map(({ collection }) => collection))) {
    const segment = publicRoutes[defaultLocale].collections[collection];
    if (segment) routes.set(`/${segment}/`, undefined);
  }
  for (const entry of entries) routes.set(entry.href, entry.lastmod);
  for (const subject of new Set(entries.flatMap((entry) => entry.subjects.map((item) => item.slug)))) {
    routes.set(`/${publicRoutes[defaultLocale].system.subjects}/${subject}`, undefined);
  }
  const body = [...routes].map(([path, lastmod]) => `<url><loc>${xml(new URL(path, 'https://luanmonteiro.com').href)}</loc>${lastmod ? `<lastmod>${xml(lastmod)}</lastmod>` : ''}</url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
