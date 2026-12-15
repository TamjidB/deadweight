import type { Range } from './types';

/**
 * The interface asks for one number and how sure you are, then stores a full range.
 * These spreads turn the answer into a range, and read a range back as an answer.
 */
export const CONFIDENCE_LEVELS = ['sure', 'fairly', 'rough'] as const;
export type Confidence = (typeof CONFIDENCE_LEVELS)[number];

/** count: people, days, visits. money: dollars. years: whole years, at least 1. fraction: 0 to 1. */
export type EstimateKind = 'count' | 'money' | 'years' | 'fraction';

/** Counts and money spread by a share of the number; fractions by percentage points. */
export const SPREAD: Record<Confidence, { relative: number; points: number }> = {
  sure: { relative: 0, points: 0 },
  fairly: { relative: 0.2, points: 0.1 },
  rough: { relative: 0.5, points: 0.25 },
};

const round6 = (v: number): number => Math.round(v * 1e6) / 1e6;

export function rangeFor(central: number, level: Confidence, kind: EstimateKind): Range {
  if (kind === 'fraction') {
    const p = SPREAD[level].points;
    return { low: round6(Math.max(0, central - p)), central, high: round6(Math.min(1, central + p)) };
  }
  if (kind === 'years') {
    const n = Math.max(1, Math.round(central));
    if (level === 'sure') return { low: n, central: n, high: n };
    if (level === 'fairly') return { low: Math.max(1, n - 1), central: n, high: n + 1 };
    return { low: Math.max(1, Math.round(n / 2)), central: n, high: n * 2 };
  }
  const s = SPREAD[level].relative;
  // Whole counts of people or days stay whole.
  const r = kind === 'count' && Number.isInteger(central) ? Math.round : round6;
  return { low: r(central * (1 - s)), central, high: r(central * (1 + s)) };
}

const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
const same = (a: Range, b: Range): boolean => near(a.low, b.low) && near(a.central, b.central) && near(a.high, b.high);

/** Which answer produced this range, or 'custom' if none did. "Fairly sure" wins ties, being the default. */
export function confidenceOf(range: Range, kind: EstimateKind): Confidence | 'custom' {
  for (const level of ['fairly', 'sure', 'rough'] as const) {
    if (same(rangeFor(range.central, level, kind), range)) return level;
  }
  return 'custom';
}

/** True when every answer gives the same range (a count of 0, say), so the range alone can't tell them apart. */
export function isAmbiguous(central: number, kind: EstimateKind): boolean {
  const first = rangeFor(central, 'sure', kind);
  return CONFIDENCE_LEVELS.every((level) => same(rangeFor(central, level, kind), first));
}
