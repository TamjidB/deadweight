import { calculate, scenarioPicker } from './calculate';
import { ADJUSTMENTS, type Adjustment, type CalcContext, type Project } from './types';

export interface AdjustmentStep {
  adjustment: Adjustment;
  /** Present value this adjustment takes away, given the ones applied before it. */
  removed: number;
  after: number;
}

export interface AdjustmentWaterfall {
  /** Present value with every adjustment at 0% and no drop-off. */
  before: number;
  steps: AdjustmentStep[];
  /** Present value with every adjustment applied: the central result. */
  after: number;
  /** The same before and after, outcome by outcome. */
  byOutcome: Record<string, { before: number; after: number }>;
}

const isAdjustment = (param: string): param is Adjustment => (ADJUSTMENTS as readonly string[]).includes(param);

/**
 * What the outcomes would be worth if the program caused all of the change, then what deadweight,
 * displacement, attribution and drop-off each take away, applied in that order. Central assumptions.
 */
export function adjustmentWaterfall(project: Project, ctx: CalcContext): AdjustmentWaterfall {
  const central = scenarioPicker('central');
  const applied = new Set<Adjustment>();
  const result = () =>
    calculate(project, ctx, (ref, r) =>
      ref.kind === 'outcome' && isAdjustment(ref.param) && !applied.has(ref.param) ? 0 : central(ref, r),
    );

  const first = result();
  const byOutcome: AdjustmentWaterfall['byOutcome'] = {};
  for (const o of first.outcomes) byOutcome[o.outcomeId] = { before: o.presentValue, after: o.presentValue };

  let previous = first.presentValue;
  const steps = ADJUSTMENTS.map((adjustment) => {
    applied.add(adjustment);
    const r = result();
    for (const o of r.outcomes) byOutcome[o.outcomeId]!.after = o.presentValue;
    const step = { adjustment, removed: previous - r.presentValue, after: r.presentValue };
    previous = r.presentValue;
    return step;
  });
  return { before: first.presentValue, steps, after: previous, byOutcome };
}
