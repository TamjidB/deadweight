import { describe, expect, it } from 'vitest';
import { calculate } from '../src/calculate';
import { adjustmentWaterfall } from '../src/waterfall';
import { ctx, outcomeA, PV_A, project } from './fixtures';

describe('adjustmentWaterfall', () => {
  const p = project();
  const w = adjustmentWaterfall(p, ctx);
  const before = 1000 / 1.05 + 1000 / 1.05 ** 2 + 1000 / 1.05 ** 3;

  it('starts from the value with no adjustments and no drop-off', () => {
    expect(w.before).toBeCloseTo(before, 6);
  });

  it('takes away each adjustment in order', () => {
    expect(w.steps.map((s) => s.adjustment)).toEqual(['deadweight', 'displacement', 'attribution', 'dropOff']);
    expect(w.steps[0]!.removed).toBeCloseTo(0.2 * before, 6);
    expect(w.steps[1]!.removed).toBeCloseTo(0, 6);
    expect(w.steps[2]!.after).toBeCloseTo(0.6 * before, 6);
  });

  it('ends at the central result, and the pieces add up', () => {
    expect(w.after).toBeCloseTo(PV_A, 6);
    expect(w.after).toBeCloseTo(calculate(p, ctx).presentValue, 6);
    expect(w.after + w.steps.reduce((s, x) => s + x.removed, 0)).toBeCloseTo(w.before, 6);
  });

  it('breaks the same figures down by outcome', () => {
    expect(w.byOutcome.a!.before).toBeCloseTo(before, 6);
    expect(w.byOutcome.a!.after).toBeCloseTo(PV_A, 6);
  });

  it('ignores outcomes that are reported, not valued', () => {
    const q = project({ outcomes: [outcomeA(), outcomeA({ id: 'b', proxy: null })] });
    expect(adjustmentWaterfall(q, ctx).before).toBeCloseTo(before, 6);
  });
});
