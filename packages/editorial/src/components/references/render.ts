import { h } from 'hastscript';
import type { ReferenceProperties } from './schema';

export function renderReferences(entries: ReferenceProperties[]) {
  return h('ol', { className: ['references'] }, entries.map(({ titulo: title, url, publicacao: publication }) => h('li', [
    url ? h('a', { href: url }, title) : h('cite', title),
    ...(publication ? [h('span', { className: ['publication'] }, publication)] : []),
  ])));
}
