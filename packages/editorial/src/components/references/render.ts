import { h } from 'hastscript';
import type { ReferenceProperties } from './schema';

export function renderReferences(entries: ReferenceProperties[]) {
  return h('ol', { className: ['references'] }, entries.map(({ title, url, source }) => h('li', [
    url ? h('a', { href: url }, title) : h('cite', title),
    ...(source ? [h('span', { className: ['publication'] }, source)] : []),
  ])));
}
