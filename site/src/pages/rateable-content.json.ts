import { createHash } from 'node:crypto';
import { syncRequestSchema } from '@luanmonteiro/contract-api';
import { allEntries } from '../data/content';

export const prerender = true;

function buildVersion(contents: readonly { id: string; rateable: boolean }[]): string {
  const configured = process.env.GITHUB_SHA?.trim();
  if (configured && /^[0-9a-f]{7,64}$/i.test(configured)) return configured.toLowerCase();
  return createHash('sha256').update(JSON.stringify(contents)).digest('hex');
}

const contents = allEntries
    .filter(({ collection }) => collection === 'publications' || collection === 'resources')
    .map(({ id, rateable }) => ({ id, rateable: rateable ?? true }));
const manifest = syncRequestSchema.parse({
  version: buildVersion(contents),
  contents,
});

export function GET() {
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}
