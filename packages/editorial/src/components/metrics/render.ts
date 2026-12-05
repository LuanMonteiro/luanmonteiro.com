import { h } from 'hastscript';
import type { MetricProperties } from './schema';

export function renderMetrics(entries: MetricProperties[]) {
  return h('dl', { className: ['metric-block'] }, entries.map(({ label, value, context }) => h('div', { className: ['metric-item'] }, [
    h('dt', label),
    h('dd', value),
    ...(context ? [h('p', { className: ['context'] }, context)] : []),
  ])));
}
