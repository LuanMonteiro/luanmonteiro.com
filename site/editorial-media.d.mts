import type { IncomingMessage, ServerResponse } from 'node:http';

export interface EditorialRouteMap {
  collections: Record<string, string>;
  packageDirectories: { files: string; data: string };
}

export function technicalMediaFolder(publicSegment: string, packageDirectories: EditorialRouteMap['packageDirectories']): 'files' | 'data' | 'images';
export function findPackageDirectory(contentRoot: string, collection: string, slug: string): string | undefined;
export function resolveEditorialMedia(contentRoot: string, localeRoutes: EditorialRouteMap, pathname: string): string | undefined;
export function createEditorialMediaMiddleware(
  contentRoot: string,
  localeRoutes: EditorialRouteMap,
): (request: IncomingMessage, response: ServerResponse, next: () => void) => void;
