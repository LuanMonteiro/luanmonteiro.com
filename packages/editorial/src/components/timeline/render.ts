import { h } from 'hastscript';
import type { TimelineProperties } from './schema';

export function renderTimeline(entries: TimelineProperties[]) {
  return h('ol', { className: ['timeline'] }, entries.map(({ data: date, titulo: title, texto: text }) => h('li', [
    h('time', date),
    h('div', [h('strong', title), h('p', text)]),
  ])));
}
