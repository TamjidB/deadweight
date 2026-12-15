import {
  DIRECTION,
  outcomeLabel,
  type Analysis,
  type AdjustmentWaterfall,
  type BreakevenItem,
  type Outcome,
  type OutcomeParam,
  type ParamRef,
  type Project,
  type SensitivityItem,
} from '@deadweight/engine';
import { defaultDiscountRate, latestCpiYear } from './data';
import { count, money, percent, ratio, years } from './format';
import { PARAM_PLAIN, type StepId } from './plain';

export const newId = (prefix: string): string => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

const zero = () => ({ low: 0, central: 0, high: 0 });

export function blankOutcome(stakeholderId: string): Outcome {
  return {
    id: newId('outcome'),
    stakeholderId,
    outcome: '',
    indicator: '',
    quantity: zero(),
    duration: { low: 1, central: 1, high: 2 },
    proxy: null,
    deadweight: { low: 0, central: 0, high: 0.1 },
    displacement: { low: 0, central: 0, high: 0.1 },
    attribution: { low: 0, central: 0, high: 0.1 },
    dropOff: { low: 0, central: 0, high: 0.1 },
    rationale: {},
  };
}

export function blankProject(): Project {
  const stakeholderId = newId('stakeholder');
  return {
    schema: 1,
    title: '',
    type: 'forecast',
    priceYear: latestCpiYear,
    discountRate: { ...defaultDiscountRate },
    stakeholders: [{ id: stakeholderId, name: '', involvement: '' }],
    inputs: [{ id: newId('input'), description: '', amount: 0, inKind: false }],
    outcomes: [blankOutcome(stakeholderId)],
  };
}

/** "O2", the short code that ties a check in the result back to its question. */
export const outcomeCode = (project: Project, outcomeId: string): string =>
  `O${project.outcomes.findIndex((o) => o.id === outcomeId) + 1}`;

export const outcomeName = (project: Project, outcomeId: string): string =>
  project.outcomes.find((o) => o.id === outcomeId)?.outcome.trim() || 'Untitled outcome';

export const stakeholderName = (project: Project, stakeholderId: string): string =>
  project.stakeholders.find((s) => s.id === stakeholderId)?.name.trim() || 'Unnamed group';

export const projectName = (project: Project): string => project.title.trim() || 'This program';

export const paramName = (ref: ParamRef): OutcomeParam | 'discountRate' => (ref.kind === 'discountRate' ? 'discountRate' : ref.param);

/** "Fewer days in provincial custody: what each is worth" */
export function assumptionLabel(project: Project, ref: ParamRef): string {
  if (ref.kind === 'discountRate') return 'Discount rate';
  return `${outcomeName(project, ref.outcomeId)}: ${PARAM_PLAIN[ref.param]}`;
}

export function formatParam(project: Project, ref: ParamRef, v: number): string {
  const name = paramName(ref);
  if (name === 'proxyValue') return money(v);
  if (name === 'duration') return years(Math.round(v));
  if (name === 'quantity') return `${count(v)} a year`;
  return percent(v);
}

/** One sentence: past which value of this assumption the program stops returning what it costs. */
export function breakevenSentence(project: Project, b: BreakevenItem, centralRatio: number | null): string | null {
  if (b.breakeven === null || centralRatio === null) return null;
  const raises = DIRECTION[paramName(b.ref)] === 1;
  const above = centralRatio >= 1;
  const side = raises === above ? 'Below' : 'Above';
  const outcome = above ? 'the program returns less than it costs' : 'the program returns more than it costs';
  return `${side} ${formatParam(project, b.ref, b.breakeven)}, ${outcome}.`;
}

/** Engine messages start with "Group: outcome: "; the code and name already say that. */
function withoutLabel(project: Project, outcomeId: string | undefined, message: string): string {
  if (!outcomeId) return message;
  const prefix = `${outcomeLabel(project, outcomeId)}: `;
  const rest = message.startsWith(prefix) ? message.slice(prefix.length) : message;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

const refKey = (ref: ParamRef): string => (ref.kind === 'discountRate' ? 'discountRate' : `${ref.outcomeId}.${ref.param}`);

export type Target = { step: StepId; outcomeId?: string };

export interface FirstLine {
  label: string;
  text: string;
  target?: Target;
}

/** claim and fix are problems (red pen); report, sensitive and weight are things to know (graphite). */
export type FirstKind = 'claim' | 'fix' | 'report' | 'sensitive' | 'weight';

export interface FirstCheck {
  key: string;
  kind: FirstKind;
  title: string;
  text?: string;
  lines?: FirstLine[];
  target?: Target;
}

const targetFor = (ref: ParamRef): Target =>
  ref.kind === 'discountRate'
    ? { step: 'result' }
    : {
        step: ['deadweight', 'displacement', 'attribution', 'dropOff'].includes(ref.param) ? 'anyway' : 'what',
        outcomeId: ref.outcomeId,
      };

/** Warnings that ask the user to change or add something. */
const FIXABLE = new Set(['proxy-no-source', 'missing-cpi', 'no-inputs', 'long-duration', 'no-range']);

const capitalize = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * What to look at before relying on the ratio, one entry per outcome where possible, in order:
 * claims without a reason, things to fix, a range that crosses 1:1, then the outcomes whose
 * assumptions move the ratio most (with their breakeven and any concentration of value).
 */
export function checksFirst(project: Project, a: Analysis, limit = 4): { items: FirstCheck[]; more: number } {
  const items: FirstCheck[] = [];
  const centralRatio = a.central.ratio;
  const outcomeTitle = (id: string) => `${outcomeCode(project, id)} ${outcomeName(project, id)}`;

  // Claims, grouped by outcome.
  const claims = new Map<string, string[]>();
  for (const c of a.checks) {
    if (c.level !== 'claim' || !c.outcomeId) continue;
    claims.set(c.outcomeId, [...(claims.get(c.outcomeId) ?? []), withoutLabel(project, c.outcomeId, c.message)]);
  }
  for (const [id, texts] of claims) {
    items.push({
      key: `claim-${id}`,
      kind: 'claim',
      title: outcomeTitle(id),
      text:
        texts.length === 1
          ? texts[0]
          : `${texts.length} answers of 0% are claims with no reason given. Say why for each, or estimate it.`,
      target: { step: 'anyway', outcomeId: id },
    });
  }

  for (const [i, c] of a.checks.entries()) {
    if (c.level !== 'warning' || !FIXABLE.has(c.id)) continue;
    items.push({
      key: `fix-${i}`,
      kind: 'fix',
      title: c.outcomeId ? outcomeTitle(c.outcomeId) : 'What goes in',
      text: withoutLabel(project, c.outcomeId, c.message),
      target: c.outcomeId ? { step: 'what', outcomeId: c.outcomeId } : c.id === 'no-inputs' ? { step: 'in' } : undefined,
    });
  }

  const crosses = a.checks.find((c) => c.id === 'range-crosses-one');
  if (crosses) items.push({ key: 'crosses', kind: 'report', title: 'The range crosses 1 : 1', text: crosses.message });

  // The assumptions that move the ratio most, grouped by outcome.
  const concentration = a.checks.find((c) => c.id === 'concentration');
  const share = (id: string) => a.central.outcomes.find((r) => r.outcomeId === id)?.share ?? 0;
  const breakevens = new Map(a.breakeven.map((b) => [refKey(b.ref), b]));
  const groups = new Map<string, FirstLine[]>();
  for (const s of a.sensitivity.filter((x: SensitivityItem) => x.swing > 0).slice(0, 3)) {
    const b = breakevens.get(refKey(s.ref));
    const be = b
      ? (breakevenSentence(project, b, centralRatio) ??
        (b.stays === 'above' ? 'On its own it can’t push the ratio below 1 : 1.' : b.stays === 'below' ? 'On its own it can’t lift the ratio above 1 : 1.' : null))
      : null;
    const lo = Math.min(s.ratioAtLow, s.ratioAtHigh);
    const hi = Math.max(s.ratioAtLow, s.ratioAtHigh);
    const key = s.ref.kind === 'outcome' ? s.ref.outcomeId : 'discountRate';
    const lines = groups.get(key) ?? [];
    lines.push({
      label: s.ref.kind === 'outcome' ? capitalize(PARAM_PLAIN[s.ref.param]) : 'Discount rate',
      text: `${ratio(lo)} to ${ratio(hi)} across your range.${be ? ` ${be}` : ''}`,
      target: targetFor(s.ref),
    });
    groups.set(key, lines);
  }
  let concentrationShown = false;
  for (const [key, lines] of groups) {
    const heavy = concentration?.outcomeId === key;
    concentrationShown ||= heavy;
    items.push({
      key: `sens-${key}`,
      kind: 'sensitive',
      title: key === 'discountRate' ? 'Discount rate' : outcomeTitle(key),
      text: heavy ? `${Math.round(share(key) * 100)}% of the value rests on this outcome, so check it hardest.` : undefined,
      lines,
    });
  }
  if (concentration?.outcomeId && !concentrationShown) {
    items.push({
      key: 'concentration',
      kind: 'weight',
      title: outcomeTitle(concentration.outcomeId),
      text: `${Math.round(share(concentration.outcomeId) * 100)}% of the value rests on this outcome, so check it hardest.`,
      target: { step: 'what', outcomeId: concentration.outcomeId },
    });
  }

  return { items: items.slice(0, limit), more: Math.max(0, items.length - limit) };
}

export interface StepState {
  done: boolean;
  /** Something here needs an answer or a reason. */
  attention: number;
}

export function stepStates(project: Project, a: Analysis): Record<StepId, StepState> {
  const claims = a.checks.filter((c) => c.level === 'claim').length;
  const inputsTotal = project.inputs.reduce((s, i) => s + i.amount, 0);
  const namedGroups = project.stakeholders.filter((s) => s.name.trim()).length;
  const describedOutcomes = project.outcomes.filter((o) => o.outcome.trim() && o.quantity.central > 0).length;
  return {
    in: { done: inputsTotal > 0, attention: 0 },
    who: { done: namedGroups > 0 && namedGroups === project.stakeholders.length, attention: 0 },
    what: { done: describedOutcomes > 0 && describedOutcomes === project.outcomes.length, attention: 0 },
    anyway: { done: describedOutcomes > 0 && claims === 0, attention: claims },
    result: { done: false, attention: 0 },
  };
}

export const removedShare = (w: AdjustmentWaterfall): number => (w.before > 0 ? (w.before - w.after) / w.before : 0);
