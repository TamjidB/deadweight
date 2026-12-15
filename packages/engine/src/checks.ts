import { cpiFactor } from './money';
import { isPoint } from './range';
import { outcomeLabel } from './sensitivity';
import type { Adjustment, CalcContext, Check, Project, Result } from './types';

export const CHECK_THRESHOLDS = {
  /** Central duration above this many years is flagged. */
  longDurationYears: 5,
  /** One outcome holding more than this share of total present value is flagged. */
  concentrationShare: 0.5,
} as const;

const ADJUSTMENT_LABEL: Record<Adjustment, string> = {
  deadweight: 'deadweight',
  displacement: 'displacement',
  attribution: 'attribution',
  dropOff: 'drop-off',
};

const ZERO_MEANS: Record<Exclude<Adjustment, 'dropOff'>, string> = {
  deadweight: 'none of this would have happened without the program',
  displacement: 'it pushed no one else out of the same outcome',
  attribution: 'no one else contributed to it',
};

const hasText = (s: string | undefined): boolean => !!s && s.trim().length > 0;

/**
 * Honesty checks. "claim" means an assumption is a strong claim made silently, "warning" means the
 * result is fragile or incomplete, and "note" is context a reader should see.
 */
export function runChecks(project: Project, ctx: CalcContext, central: Result, conservative: Result): Check[] {
  const checks: Check[] = [];

  for (const o of project.outcomes) {
    const label = outcomeLabel(project, o.id);
    const base = { outcomeId: o.id };

    if (!o.proxy) {
      checks.push({ ...base, id: 'not-valued', level: 'note', message: `${label} is reported but not given a dollar value.` });
      continue;
    }

    for (const adj of ['deadweight', 'displacement', 'attribution'] as const) {
      if (o[adj].central === 0 && !hasText(o.rationale?.[adj])) {
        checks.push({
          ...base,
          id: 'unexplained-zero',
          level: 'claim',
          message: `${label}: ${ADJUSTMENT_LABEL[adj]} is 0%, which claims ${ZERO_MEANS[adj]}. Explain why, or estimate it.`,
        });
      }
    }

    if (o.duration.central > 1 && o.dropOff.central === 0 && !hasText(o.rationale?.dropOff)) {
      checks.push({
        ...base,
        id: 'no-drop-off',
        level: 'claim',
        message: `${label}: lasts ${o.duration.central} years with 0% drop-off, which claims the effect does not fade. Explain why, or estimate it.`,
      });
    }

    if (o.duration.central > CHECK_THRESHOLDS.longDurationYears) {
      checks.push({
        ...base,
        id: 'long-duration',
        level: 'warning',
        message: `${label}: claimed for ${o.duration.central} years. Long durations drive the ratio, so cite evidence for how long the outcome lasts.`,
      });
    }

    const ranges = [o.quantity, o.duration, o.proxy.value, o.deadweight, o.displacement, o.attribution, o.dropOff];
    if (ranges.every(isPoint)) {
      checks.push({
        ...base,
        id: 'no-range',
        level: 'warning',
        message: `${label}: every assumption is a single number, so the result will look more certain than it is.`,
      });
    }

    if (!hasText(o.proxy.source.title) && !hasText(o.proxy.source.url)) {
      checks.push({ ...base, id: 'proxy-no-source', level: 'warning', message: `${label}: the financial proxy has no source.` });
    }

    if (cpiFactor(o.proxy.priceYear, project.priceYear, ctx.cpi) === null) {
      checks.push({
        ...base,
        id: 'missing-cpi',
        level: 'warning',
        message: `${label}: no CPI value for ${o.proxy.priceYear} or ${project.priceYear}, so the proxy could not be converted to ${project.priceYear} dollars.`,
      });
    }

    if (hasText(o.proxy.caveat)) {
      checks.push({ ...base, id: 'proxy-caveat', level: 'note', message: `${label}: ${o.proxy.caveat}` });
    }
  }

  const top = central.outcomes.reduce<(typeof central.outcomes)[number] | undefined>(
    (best, r) => (!best || r.share > best.share ? r : best),
    undefined,
  );
  if (top && top.share > CHECK_THRESHOLDS.concentrationShare && central.outcomes.filter((r) => r.valued).length > 1) {
    checks.push({
      outcomeId: top.outcomeId,
      id: 'concentration',
      level: 'warning',
      message: `${Math.round(top.share * 100)}% of the value rests on one outcome (${outcomeLabel(project, top.outcomeId)}). Check it hardest.`,
    });
  }

  if (central.ratio === null) {
    checks.push({ id: 'no-inputs', level: 'warning', message: 'No inputs entered, so there is no ratio. Add what was invested, including in-kind.' });
  } else if (conservative.ratio !== null && central.ratio > 1 && conservative.ratio < 1) {
    checks.push({
      id: 'range-crosses-one',
      level: 'warning',
      message: 'In the conservative scenario the program returns less than it costs. Say so when you report the ratio.',
    });
  }

  if (project.inputs.length > 0 && project.inputs.every((i) => !i.inKind)) {
    checks.push({ id: 'no-in-kind', level: 'note', message: 'All inputs are cash. Volunteer time, donated goods and space are inputs too.' });
  }

  for (const s of project.stakeholders) {
    if (!hasText(s.involvement)) {
      checks.push({
        stakeholderId: s.id,
        id: 'stakeholder-not-involved',
        level: 'note',
        message: `${s.name}: note how this group was involved in deciding what changed for them.`,
      });
    }
    if (!project.outcomes.some((o) => o.stakeholderId === s.id)) {
      checks.push({ stakeholderId: s.id, id: 'stakeholder-no-outcomes', level: 'note', message: `${s.name} has no outcomes.` });
    }
  }

  const order = { claim: 0, warning: 1, note: 2 } as const;
  return checks.sort((a, b) => order[a.level] - order[b.level]);
}
