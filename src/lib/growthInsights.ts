import { Entry } from '../types';
import { getGrowthPercentile } from './growthStandards';

type Metric = 'height' | 'weight';

export function ageInDays(entry: Entry, birthDate: string | null) {
  if (!birthDate) return entry.daysOld;
  return (Date.parse(entry.date.slice(0, 10)) - Date.parse(birthDate.slice(0, 10))) / 86400000;
}

export function percentileLabel(gender: string, metric: Metric, age: number, value: number) {
  if (!value || getGrowthPercentile(gender, metric, age, 0) === undefined) return '';
  // Invert the same WHO LMS curve used by the reference lines.
  let low = -4;
  let high = 4;
  for (let i = 0; i < 32; i++) {
    const z = (low + high) / 2;
    if (getGrowthPercentile(gender, metric, age, z) < value) low = z;
    else high = z;
  }
  // Standard normal CDF, Abramowitz and Stegun 26.2.17.
  const z = (low + high) / 2;
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t *
    (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  const rank = 100 * (z < 0 ? tail : 1 - tail);
  if (rank < 0.95) return '低于 P1';
  if (rank > 99.05) return '高于 P99';
  return '约 P' + Number(rank.toFixed(1));
}

export function change(first: Entry, last: Entry, metric: Metric) {
  const days = (Date.parse(last.date.slice(0, 10)) - Date.parse(first.date.slice(0, 10))) / 86400000;
  const delta = Number((last[metric]! - first[metric]!).toFixed(2));
  return `${days} 天 ${delta > 0 ? '+' : ''}${delta} ${metric === 'height' ? 'cm' : 'kg'}`;
}

export function trend(entries: Entry[], metric: Metric) {
  const latest = entries[entries.length - 1];
  const previous = entries[entries.length - 2];
  const cutoff = Date.parse(latest.date.slice(0, 10)) - 30 * 86400000;
  const first = entries.find(entry => Date.parse(entry.date.slice(0, 10)) >= cutoff)!;
  return [
    previous ? '较上次 · ' + change(previous, latest, metric) : '暂无上次测量',
    first !== latest ? '截至本次近 30 天 · ' + change(first, latest, metric) : '近 30 天仅一次测量',
  ];
}
