import { syncRequestSchema } from '@luanmonteiro/contract-api';
import { applicationRoot, contentDirectory, loadEditorialIndex } from '../data/editorial';

export const prerender = true;

export async function GET() {
  const { entries } = await loadEditorialIndex();
  const contents = entries.filter(({ collection }) => collection === 'publications' || collection === 'resources').map(({ id, rateable }) => ({ id, rateable: rateable ?? true }));
  let version = process.env.CONTENT_REVISION?.trim();
  if (!version) {
    try { version = (await import('node:child_process')).execFileSync('git', ['rev-parse', 'HEAD'], { cwd: contentDirectory, encoding: 'utf8' }).trim(); }
    catch { version = (await import('node:child_process')).execFileSync('git', ['rev-parse', 'HEAD'], { cwd: applicationRoot, encoding: 'utf8' }).trim(); }
  }
  const manifest = syncRequestSchema.parse({ version, contents });
  return new Response(JSON.stringify(manifest, null, 2), { headers: { 'content-type': 'application/json; charset=utf-8' } });
}
