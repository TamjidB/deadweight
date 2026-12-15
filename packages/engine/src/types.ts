/** A low / central / high estimate. Invariant: low ≤ central ≤ high. */
export interface Range {
  low: number;
  central: number;
  high: number;
}

/** Domains of Canada's Quality of Life Framework. */
export type QolDomain = 'prosperity' | 'health' | 'society' | 'environment' | 'good-governance';

export interface SourceRef {
  title: string;
  publisher?: string;
  url?: string;
  /** e.g. "Table 35-10-0013-01" */
  table?: string;
  /** e.g. "Statistics Canada Open Licence" */
  licence?: string;
}

export interface Stakeholder {
  id: string;
  name: string;
  /** How this group shaped the analysis (SVI principle 1). Empty is flagged. */
  involvement?: string;
}

export interface Input {
  id: string;
  description: string;
  /** In the project's price year, Canadian dollars. */
  amount: number;
  inKind: boolean;
  stakeholderId?: string;
  note?: string;
}

export interface Proxy {
  /** Set when the proxy came from the starter library. */
  libraryId?: string;
  description: string;
  /** What one unit of quantity is, e.g. "per inmate-day". */
  unit: string;
  /** Dollars per unit per year, in priceYear dollars. */
  value: Range;
  priceYear: number;
  source: SourceRef;
  /** Carried with the proxy and surfaced as a note, e.g. "average, not marginal, cost". */
  caveat?: string;
}

export const ADJUSTMENTS = ['deadweight', 'displacement', 'attribution', 'dropOff'] as const;
export type Adjustment = (typeof ADJUSTMENTS)[number];

export interface Outcome {
  id: string;
  stakeholderId: string;
  /** The change experienced, written from the stakeholder's side. */
  outcome: string;
  indicator: string;
  indicatorSource?: string;
  /** Units experiencing the outcome each year (people, days, visits). */
  quantity: Range;
  /** Years the outcome lasts. Whole years, at least 1. */
  duration: Range;
  /** null: the outcome matters but is reported, not valued. */
  proxy: Proxy | null;
  /** Share that would have happened anyway (0–1). */
  deadweight: Range;
  /** Share that displaced the same outcome elsewhere (0–1). */
  displacement: Range;
  /** Share due to others (0–1). */
  attribution: Range;
  /** Decline per year after the first (0–1). */
  dropOff: Range;
  rationale?: Partial<Record<Adjustment, string>>;
  qolDomain?: QolDomain;
}

export interface Project {
  schema: 1;
  title: string;
  organization?: string;
  type: 'forecast' | 'evaluative';
  description?: string;
  /** All dollar values are converted to this year's prices. */
  priceYear: number;
  /** Real discount rate (0.03 = 3%). */
  discountRate: Range;
  stakeholders: Stakeholder[];
  inputs: Input[];
  outcomes: Outcome[];
}

/** Consumer Price Index by year, any base. */
export type CpiSeries = Readonly<Record<string, number>>;

export interface CalcContext {
  cpi: CpiSeries;
}

/** The assumptions that vary by outcome, plus the project-wide discount rate. */
export const OUTCOME_PARAMS = ['quantity', 'duration', 'proxyValue', 'deadweight', 'displacement', 'attribution', 'dropOff'] as const;
export type OutcomeParam = (typeof OUTCOME_PARAMS)[number];

export type ParamRef = { kind: 'outcome'; outcomeId: string; param: OutcomeParam } | { kind: 'discountRate' };

export type Scenario = 'conservative' | 'central' | 'optimistic';

export interface OutcomeResult {
  outcomeId: string;
  valued: boolean;
  /** Proxy value per unit after conversion to the project's price year. */
  proxyValue: number;
  /** Value in year 1 after deadweight, displacement and attribution, before discounting. */
  impactYear1: number;
  /** Sum over all years before discounting. */
  undiscounted: number;
  presentValue: number;
  /** Share of total present value (0–1). */
  share: number;
}

export interface Result {
  scenario: Scenario | 'custom';
  discountRate: number;
  inputsTotal: number;
  presentValue: number;
  npv: number;
  /** Total PV ÷ inputs. null when inputs total 0. */
  ratio: number | null;
  outcomes: OutcomeResult[];
}

export interface SensitivityItem {
  ref: ParamRef;
  label: string;
  lowValue: number;
  highValue: number;
  /** Ratio with this assumption at its low / high value, everything else central. */
  ratioAtLow: number;
  ratioAtHigh: number;
  swing: number;
}

export interface BreakevenItem {
  ref: ParamRef;
  label: string;
  central: number;
  /** Value at which the ratio is 1:1, or null if none in the valid range. */
  breakeven: number | null;
  /** When breakeven is null: whether the ratio stays above or below 1:1 across the range. */
  stays?: 'above' | 'below';
}

export type CheckLevel = 'claim' | 'warning' | 'note';

export interface Check {
  id: string;
  level: CheckLevel;
  message: string;
  outcomeId?: string;
  stakeholderId?: string;
}

export interface Problem {
  path: string;
  message: string;
}

export interface Analysis {
  central: Result;
  conservative: Result;
  optimistic: Result;
  /** Central assumptions at the Treasury Board central rate (7%). */
  atReferenceRate: Result;
  referenceRate: number;
  sensitivity: SensitivityItem[];
  breakeven: BreakevenItem[];
  checks: Check[];
  notValued: string[];
}
