import { cpiFactor } from './money';
import { clamp01 } from './range';
import type {
  CalcContext,
  Outcome,
  OutcomeParam,
  OutcomeResult,
  ParamRef,
  Project,
  Range,
  Result,
  Scenario,
} from './types';

/**
 * Whether raising an assumption raises (+1) or lowers (−1) the value of the project.
 * The conservative scenario takes the end of each range that lowers value.
 */
export const DIRECTION: Record<OutcomeParam | 'discountRate', 1 | -1> = {
  quantity: 1,
  duration: 1,
  proxyValue: 1,
  deadweight: -1,
  displacement: -1,
  attribution: -1,
  dropOff: -1,
  discountRate: -1,
};

export const PARAM_LABEL: Record<OutcomeParam | 'discountRate', string> = {
  quantity: 'Quantity',
  duration: 'Duration',
  proxyValue: 'Financial proxy',
  deadweight: 'Deadweight',
  displacement: 'Displacement',
  attribution: 'Attribution',
  dropOff: 'Drop-off',
  discountRate: 'Discount rate',
};

/** Picks one value from each assumption's range. */
export type Picker = (ref: ParamRef, range: Range) => number;

export const paramKey = (ref: ParamRef): string =>
  ref.kind === 'discountRate' ? 'discountRate' : `${ref.outcomeId}.${ref.param}`;

const paramName = (ref: ParamRef): OutcomeParam | 'discountRate' =>
  ref.kind === 'discountRate' ? 'discountRate' : ref.param;

export function scenarioPicker(scenario: Scenario): Picker {
  if (scenario === 'central') return (_ref, r) => r.central;
  const wantHigh = scenario === 'optimistic' ? 1 : -1;
  return (ref, r) => (DIRECTION[paramName(ref)] === wantHigh ? r.high : r.low);
}

/** Central values, except where `overrides` sets one assumption to a specific value. */
export function overridePicker(overrides: ReadonlyMap<string, number>, base: Picker = scenarioPicker('central')): Picker {
  return (ref, r) => overrides.get(paramKey(ref)) ?? base(ref, r);
}

/** The range an assumption is drawn from. For proxyValue this is in the proxy's own price year. */
export function rangeOf(project: Project, ref: ParamRef): Range | null {
  if (ref.kind === 'discountRate') return project.discountRate;
  const o = project.outcomes.find((x) => x.id === ref.outcomeId);
  if (!o) return null;
  if (ref.param === 'proxyValue') return o.proxy?.value ?? null;
  return o[ref.param];
}

const outcomeRef = (o: Outcome, param: OutcomeParam): ParamRef => ({ kind: 'outcome', outcomeId: o.id, param });

function valueOutcome(o: Outcome, project: Project, ctx: CalcContext, pick: Picker, rate: number): OutcomeResult {
  if (!o.proxy) {
    return { outcomeId: o.id, valued: false, proxyValue: 0, impactYear1: 0, undiscounted: 0, presentValue: 0, share: 0 };
  }
  // A missing CPI year is reported by the checks; the value is used unconverted meanwhile.
  const factor = cpiFactor(o.proxy.priceYear, project.priceYear, ctx.cpi) ?? 1;
  const quantity = Math.max(0, pick(outcomeRef(o, 'quantity'), o.quantity));
  const duration = Math.max(0, Math.round(pick(outcomeRef(o, 'duration'), o.duration)));
  const proxyValue = Math.max(0, pick(outcomeRef(o, 'proxyValue'), o.proxy.value)) * factor;
  const deadweight = clamp01(pick(outcomeRef(o, 'deadweight'), o.deadweight));
  const displacement = clamp01(pick(outcomeRef(o, 'displacement'), o.displacement));
  const attribution = clamp01(pick(outcomeRef(o, 'attribution'), o.attribution));
  const dropOff = clamp01(pick(outcomeRef(o, 'dropOff'), o.dropOff));

  const impactYear1 = quantity * proxyValue * (1 - deadweight) * (1 - displacement) * (1 - attribution);
  let undiscounted = 0;
  let presentValue = 0;
  for (let t = 1; t <= duration; t++) {
    const value = impactYear1 * (1 - dropOff) ** (t - 1);
    undiscounted += value;
    presentValue += value / (1 + rate) ** t;
  }
  return { outcomeId: o.id, valued: true, proxyValue, impactYear1, undiscounted, presentValue, share: 0 };
}

/** Values the project with one value per assumption, chosen by `pick`. */
export function calculate(
  project: Project,
  ctx: CalcContext,
  pick: Picker = scenarioPicker('central'),
  scenario: Result['scenario'] = 'central',
): Result {
  const discountRate = Math.max(0, pick({ kind: 'discountRate' }, project.discountRate));
  const inputsTotal = project.inputs.reduce((sum, i) => sum + i.amount, 0);
  const outcomes = project.outcomes.map((o) => valueOutcome(o, project, ctx, pick, discountRate));
  const presentValue = outcomes.reduce((sum, o) => sum + o.presentValue, 0);
  for (const o of outcomes) o.share = presentValue > 0 ? o.presentValue / presentValue : 0;
  return {
    scenario,
    discountRate,
    inputsTotal,
    presentValue,
    npv: presentValue - inputsTotal,
    ratio: inputsTotal > 0 ? presentValue / inputsTotal : null,
    outcomes,
  };
}

export const calculateScenario = (project: Project, ctx: CalcContext, scenario: Scenario): Result =>
  calculate(project, ctx, scenarioPicker(scenario), scenario);
