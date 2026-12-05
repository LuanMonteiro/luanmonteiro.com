import { allEntries, contentEntries } from '../data/content';
import { collectionUrl, contentCollectionKeys, defaultLocale, publicRoutes } from '../data/routes';

export const prerender = true;

function location(path: string): string {
  return `<url><loc>https://luanmonteiro.com${path}</loc></url>`;
}

const collectionUrls = contentCollectionKeys
  .filter((collection) => contentEntries[collection].length > 0)
  .map((collection) => collectionUrl(collection));
const routes = [
  '/',
  ...collectionUrls,
  ...allEntries.map(({ href }) => href),
  `/${publicRoutes[defaultLocale].system.editorialCatalog}`,
];

export function GET() {
  const body = routes.map(location).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`, {
    headers: { 'content-type': 'application/xml; charset=utf-8' },
  });
}
