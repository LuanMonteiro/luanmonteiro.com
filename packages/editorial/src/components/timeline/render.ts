import { h } from 'hastscript';
import type { TimelineProperties } from './schema';

export function renderTimeline(entries: TimelineProperties[]) {
  return h('ol', { className: ['timeline'] }, entries.map(({ date, title, text }) => h('li', [
    h('time', date),
    h('div', [h('strong', title), h('p', text)]),
  ])));
}
