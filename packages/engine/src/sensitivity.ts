import { PARAM_LABEL, calculate, overridePicker, paramKey } from './calculate';
import { cpiFactor } from './money';
import { isPoint } from './range';
import type { BreakevenItem, CalcContext, OutcomeParam, ParamRef, Project, Range, SensitivityItem } from './types';
import { OUTCOME_PARAMS } from './types';

export interface ParamInfo {
  ref: ParamRef;
  label: string;
  /** Range in the units the calculation uses (proxy values in project price-year dollars). */
  range: Range;
}

const FRACTIONS: ReadonlySet<OutcomeParam> = new Set(['deadweight', 'displacement', 'attribution', 'dropOff']);

export function outcomeLabel(project: Project, outcomeId: string): string {
  const o = project.outcomes.find((x) => x.id === outcomeId);
  if (!o) return outcomeId;
  const what = o.outcome.trim() || 'Untitled outcome';
  const who = project.stakeholders.find((s) => s.id === o.stakeholderId)?.name.trim();
  return who ? `${who}: ${what}` : what;
}

/** Every assumption that feeds the calculation: each valued outcome's parameters, then the discount rate. */
export function parameters(project: Project, ctx: CalcContext): ParamInfo[] {
  const out: ParamInfo[] = [];
  for (const o of project.outcomes) {
    if (!o.proxy) continue;
    const factor = cpiFactor(o.proxy.priceYear, project.priceYear, ctx.cpi) ?? 1;
    for (const param of OUTCOME_PARAMS) {
      const raw = param === 'proxyValue' ? o.proxy.value : o[param];
      const range =
        param === 'proxyValue' ? { low: raw.low * factor, central: raw.central * factor, high: raw.high * factor } : raw;
      out.push({
        ref: { kind: 'outcome', outcomeId: o.id, param },
        label: `${outcomeLabel(project, o.id)} · ${PARAM_LABEL[param]}`,
        range,
      });
    }
  }
  out.push({ ref: { kind: 'discountRate' }, label: PARAM_LABEL.discountRate, range: project.discountRate });
  return out;
}

/**
 * Overrides are given in calculation units. Proxy values are converted to the project's price
 * year inside calculate(), so an override for proxyValue is converted back to the proxy's year.
 */
function overrideFor(project: Project, ctx: CalcContext, ref: ParamRef, value: number): Map<string, number> {
  let v = value;
  if (ref.kind === 'outcome' && ref.param === 'proxyValue') {
    const o = project.outcomes.find((x) => x.id === ref.outcomeId);
    const factor = o?.proxy ? (cpiFactor(o.proxy.priceYear, project.priceYear, ctx.cpi) ?? 1) : 1;
    v = value / factor;
  }
  return new Map([[paramKey(ref), v]]);
}

/** Ratio with one assumption set to `value`, everything else central. */
export function ratioWith(project: Project, ctx: CalcContext, ref: ParamRef, value: number): number | null {
  return calculate(project, ctx, overridePicker(overrideFor(project, ctx, ref, value)), 'custom').ratio;
}

/** One-at-a-time sensitivity, largest swing first (a tornado chart). */
export function sensitivity(project: Project, ctx: CalcContext): SensitivityItem[] {
  const items: SensitivityItem[] = [];
  for (const p of parameters(project, ctx)) {
    if (isPoint(p.range)) continue;
    const ratioAtLow = ratioWith(project, ctx, p.ref, p.range.low);
    const ratioAtHigh = ratioWith(project, ctx, p.ref, p.range.high);
    if (ratioAtLow === null || ratioAtHigh === null) return [];
    items.push({
      ref: p.ref,
      label: p.label,
      lowValue: p.range.low,
      highValue: p.range.high,
      ratioAtLow,
      ratioAtHigh,
      swing: Math.abs(ratioAtHigh - ratioAtLow),
    });
  }
  return items.sort((a, b) => b.swing - a.swing);
}

const MAX_DURATION_SEARCH = 100;

function bisect(f: (v: number) => number, lo: number, hi: number): number {
  let flo = f(lo);
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const fm = f(mid);
    if (Math.sign(fm) === Math.sign(flo)) {
      lo = mid;
      flo = fm;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}

function breakevenFor(project: Project, ctx: CalcContext, p: ParamInfo): BreakevenItem {
  const base = { ref: p.ref, label: p.label, central: p.range.central };
  const name = p.ref.kind === 'discountRate' ? 'discountRate' : p.ref.param;
  const g = (v: number) => (ratioWith(project, ctx, p.ref, v) ?? 0) - 1;

  if (name === 'duration') {
    // Smallest whole number of years at which the ratio reaches 1:1.
    if (g(1) >= 0) return { ...base, breakeven: null, stays: 'above' };
    for (let d = 2; d <= MAX_DURATION_SEARCH; d++) if (g(d) >= 0) return { ...base, breakeven: d };
    return { ...base, breakeven: null, stays: 'below' };
  }

  let lo = 0;
  let hi: number;
  if (FRACTIONS.has(name as OutcomeParam) || name === 'discountRate') {
    hi = 1;
  } else {
    // Quantity and proxy value are linear in the ratio: search upward until 1:1 is crossed.
    hi = Math.max(p.range.central, 1);
    let tries = 0;
    while (Math.sign(g(hi)) === Math.sign(g(lo)) && tries++ < 40) hi *= 2;
  }
  const glo = g(lo);
  const ghi = g(hi);
  if (glo === 0) return { ...base, breakeven: lo };
  if (Math.sign(glo) === Math.sign(ghi)) return { ...base, breakeven: null, stays: glo > 0 ? 'above' : 'below' };
  return { ...base, breakeven: bisect(g, lo, hi) };
}

/** For each assumption, the value at which the ratio would be exactly 1:1, everything else central. */
export function breakeven(project: Project, ctx: CalcContext): BreakevenItem[] {
  if (calculate(project, ctx).ratio === null) return [];
  return parameters(project, ctx).map((p) => breakevenFor(project, ctx, p));
}
