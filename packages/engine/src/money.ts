import type { CpiSeries } from './types';

/**
 * Factor that converts dollars of `fromYear` into dollars of `toYear` using the CPI.
 * null when either year has no CPI value.
 */
export function cpiFactor(fromYear: number, toYear: number, cpi: CpiSeries): number | null {
  if (fromYear === toYear) return 1;
  const from = cpi[String(fromYear)];
  const to = cpi[String(toYear)];
  if (from === undefined || to === undefined || from <= 0) return null;
  return to / from;
}

/** `value` in `fromYear` dollars, expressed in `toYear` dollars. null when the CPI lacks either year. */
export function convertPrice(value: number, fromYear: number, toYear: number, cpi: CpiSeries): number | null {
  const factor = cpiFactor(fromYear, toYear, cpi);
  return factor === null ? null : value * factor;
}
