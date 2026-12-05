import { loadEditorialIndex } from '../data/editorial';

export const prerender = true;
export async function GET() {
  const { entries } = await loadEditorialIndex();
  const body = ['# luanmonteiro.com', '', 'Publicações e projetos publicados.', '', ...entries.map((entry) => `- [${entry.title}](https://luanmonteiro.com${entry.href}): ${entry.description}`)].join('\n');
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
