import type { Range } from './types';

/** A range with no uncertainty. */
export const point = (value: number): Range => ({ low: value, central: value, high: value });

export const isPoint = (r: Range): boolean => r.low === r.central && r.central === r.high;

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export const isOrdered = (r: Range): boolean => r.low <= r.central && r.central <= r.high;
