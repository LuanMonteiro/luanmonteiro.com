import { loadEditorialIndex } from '../data/editorial';
import { defaultLocale } from '../data/routes';
import { messages } from '../locales';

export const prerender = true;
const xml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export async function GET() {
  const { entries } = await loadEditorialIndex();
  const items = [...entries].sort((a, b) => b.date.localeCompare(a.date)).map((entry) => {
    const link = xml(new URL(entry.href, 'https://luanmonteiro.com').href);
    const markdown = entry.body.replace(/\]\]\>/g, ']]]]><![CDATA[>');
    return `<item><title>${xml(entry.title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><description>${xml(entry.description)}</description><content:encoded><![CDATA[${markdown}]]></content:encoded><pubDate>${new Date(`${entry.date}T12:00:00-03:00`).toUTCString()}</pubDate></item>`;
  }).join('');
  const body = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>luanmonteiro.com</title><link>https://luanmonteiro.com</link><description>${xml(messages.discovery.rssDescription)}</description><language>${defaultLocale}</language>${items}</channel></rss>`;
  return new Response(body, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
}
