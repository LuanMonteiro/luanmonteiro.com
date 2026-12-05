import { execFileSync } from 'node:child_process';
import { applicationRoot, contentDirectory } from '../data/editorial';

export const prerender = true;
function revision(environment: string, cwd: string): string {
  const configured = process.env[environment]?.trim();
  if (configured && /^[0-9a-f]{7,64}$/i.test(configured)) return configured.toLowerCase();
  try { return execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim(); }
  catch { throw new Error(`Não foi possível obter ${environment} do Git; informe a revisão no ambiente do build.`); }
}
export function GET() {
  return Response.json({ appRevision: revision('APP_REVISION', applicationRoot), contentRevision: revision('CONTENT_REVISION', contentDirectory) });
}
