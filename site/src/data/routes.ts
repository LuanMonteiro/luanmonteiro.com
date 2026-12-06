import { DEFAULT_LOCALE, type Collection } from '@luanmonteiro/contract-api';
import publicRoutesData from './public-routes.json';

export const defaultLocale = DEFAULT_LOCALE;
export const contentCollectionKeys = ['publications', 'projects', 'ventures', 'resources'] as const;
export const publicRoutes = publicRoutesData;

export function collectionSegment(collection: Collection): string {
  return publicRoutes[defaultLocale].collections[collection];
}

export function collectionUrl(collection: Collection): string {
  const segment = collectionSegment(collection);
  return segment ? `/${segment}/` : '/';
}

export function contentUrl(collection: Collection, slug: string): string {
  const segment = collectionSegment(collection);
  return segment ? `/${segment}/${slug}` : `/${slug}`;
}

export function contentUrlFromId(id: string): string {
  const [collection, slug] = id.split('/') as [Collection, string | undefined];
  if (!slug || !(collection in publicRoutes[defaultLocale].collections)) {
    throw new Error(`Invalid content identifier: ${id}`);
  }
  return contentUrl(collection, slug);
}

type SystemPage = keyof (typeof publicRoutes)[typeof defaultLocale]['system'];

export function systemPath(page: SystemPage): string {
  return `/${publicRoutes[defaultLocale].system[page]}`;
}

export const systemPaths = Object.values(publicRoutes[defaultLocale].system).map((route) => `/${route}`);
