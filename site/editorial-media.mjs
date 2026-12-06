import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const packageFolderNames = new Set(['images', 'data', 'files']);

const editorialMediaTypes = {
  '.avif': 'image/avif', '.csv': 'text/csv; charset=utf-8', '.gif': 'image/gif', '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg', '.json': 'application/json; charset=utf-8', '.pdf': 'application/pdf', '.png': 'image/png',
  '.svg': 'image/svg+xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.webp': 'image/webp',
};

export function technicalMediaFolder(publicSegment, packageDirectories) {
  if (publicSegment === packageDirectories.files) return 'files';
  if (publicSegment === packageDirectories.data) return 'data';
  return 'images';
}

export function findPackageDirectory(contentRoot, collection, slug) {
  if (!slug || slug.includes('\0') || slug === '.' || slug === '..') return undefined;
  const root = path.resolve(contentRoot, collection);
  if (!existsSync(root)) return undefined;
  const direct = path.resolve(root, slug);
  if (direct.startsWith(`${root}${path.sep}`) && existsSync(direct)) {
    try {
      if (statSync(direct).isDirectory()) return direct;
    } catch {
      // A broken directory entry falls through to the nested lookup.
    }
  }
  const visit = (directory, depth) => {
    if (depth > 3) return undefined;
    let entries;
    try { entries = readdirSync(directory, { withFileTypes: true }); } catch { return undefined; }
    for (const item of entries) {
      if (!item.isDirectory() || item.name.startsWith('.') || item.name.startsWith('_') || packageFolderNames.has(item.name)) continue;
      const absolute = path.resolve(directory, item.name);
      if (!absolute.startsWith(`${root}${path.sep}`)) continue;
      if (item.name === slug) return absolute;
      const nested = visit(absolute, depth + 1);
      if (nested) return nested;
    }
    return undefined;
  };
  return visit(root, 0);
}

export function resolveEditorialMedia(contentRoot, localeRoutes, pathname) {
  const parts = pathname.split('/').filter(Boolean);
  const collectionRoutes = localeRoutes.collections;
  const packageDirectories = localeRoutes.packageDirectories;
  const publicMediaSegments = new Set(['images', packageDirectories.files, packageDirectories.data]);
  const matchedCollection = Object.entries(collectionRoutes).find(([, segment]) => segment && segment === parts[0]);
  const collection = matchedCollection?.[0] ?? (publicMediaSegments.has(parts[1]) ? 'pages' : undefined);
  const packageIndex = matchedCollection ? 1 : 0;
  const mediaIndex = packageIndex + 1;
  if (!collection || parts.length <= mediaIndex + 1 || !publicMediaSegments.has(parts[mediaIndex])) return undefined;
  let slug;
  let relativeMedia;
  try {
    slug = decodeURIComponent(parts[packageIndex]);
    relativeMedia = parts.slice(mediaIndex + 1).map(decodeURIComponent);
  } catch {
    return undefined;
  }
  if (relativeMedia.some((part) => !part || part === '.' || part === '..')) return undefined;
  const packageDirectory = findPackageDirectory(contentRoot, collection, slug);
  if (!packageDirectory) return undefined;
  const folder = technicalMediaFolder(parts[mediaIndex], packageDirectories);
  const target = path.resolve(packageDirectory, folder, ...relativeMedia);
  if (!target.startsWith(`${path.resolve(packageDirectory)}${path.sep}`)) return undefined;
  try {
    if (!statSync(target).isFile()) return undefined;
  } catch {
    return undefined;
  }
  return target;
}

export function createEditorialMediaMiddleware(contentRoot, localeRoutes) {
  return function editorialMedia(request, response, next) {
    let pathname;
    try { pathname = new URL(request.url ?? '/', 'http://localhost').pathname; } catch { return next(); }
    const target = resolveEditorialMedia(contentRoot, localeRoutes, pathname);
    if (!target) return next();
    if (request.method !== 'GET' && request.method !== 'HEAD') return next();
    response.statusCode = 200;
    response.setHeader('content-type', editorialMediaTypes[path.extname(target).toLowerCase()] ?? 'application/octet-stream');
    response.setHeader('cache-control', 'no-store');
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    response.end(readFileSync(target));
  };
}
