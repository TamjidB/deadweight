import { describe, expect, it } from 'vitest';
import { calculate } from '../src/calculate';
import { point } from '../src/range';
import { breakeven, ratioWith, sensitivity } from '../src/sensitivity';
import type { ParamRef } from '../src/types';
import { ctx, outcomeA, project } from './fixtures';

const ref = (param: Exclude<ParamRef, { kind: 'discountRate' }>['param'], outcomeId = 'a'): ParamRef => ({
  kind: 'outcome',
  outcomeId,
  param,
});

describe('sensitivity', () => {
  it('lists only ranged assumptions, largest swing first', () => {
    const p = project({
      outcomes: [
        outcomeA({
          deadweight: { low: 0.1, central: 0.2, high: 0.3 },
          quantity: { low: 5, central: 10, high: 15 },
        }),
      ],
    });
    const items = sensitivity(p, ctx);
    expect(items.map((i) => (i.ref.kind === 'outcome' ? i.ref.param : 'discountRate'))).toEqual(['quantity', 'deadweight']);
    expect(items[0]!.swing).toBeGreaterThan(items[1]!.swing);
    const dw = items[1]!;
    expect(dw.ratioAtLow).toBeGreaterThan(dw.ratioAtHigh);
  });

  it('returns nothing when there is no ratio', () => {
    const p = project({ inputs: [], outcomes: [outcomeA({ quantity: { low: 5, central: 10, high: 15 } })] });
    expect(sensitivity(p, ctx)).toEqual([]);
  });
});

describe('breakeven', () => {
  // Central ratio ≈ 2.92: three times the hand-checked outcome against $1,000.
  const p = project({ outcomes: [outcomeA({ quantity: point(30) })] });
  const find = (r: ParamRef) =>
    breakeven(p, ctx).find((b) => JSON.stringify(b.ref) === JSON.stringify(r))!;

  it('finds the deadweight at which the ratio is 1:1', () => {
    const b = find(ref('deadweight'));
    expect(b.breakeven).not.toBeNull();
    expect(b.breakeven!).toBeGreaterThan(0.2);
    expect(ratioWith(p, ctx, ref('deadweight'), b.breakeven!)).toBeCloseTo(1, 6);
  });

  it('finds the proxy value at which the ratio is 1:1, in project price-year dollars', () => {
    const base = outcomeA({ quantity: point(30) });
    const older = project({ outcomes: [{ ...base, proxy: { ...base.proxy!, priceYear: 2023 } }] });
    const b = breakeven(older, ctx).find((x) => x.ref.kind === 'outcome' && x.ref.param === 'proxyValue')!;
    expect(b.central).toBeCloseTo(110, 9);
    expect(ratioWith(older, ctx, b.ref, b.breakeven!)).toBeCloseTo(1, 6);
  });

  it('finds the shortest whole-year duration that reaches 1:1', () => {
    const lower = project({ outcomes: [outcomeA({ quantity: point(12) })] });
    const b = breakeven(lower, ctx).find((x) => x.ref.kind === 'outcome' && x.ref.param === 'duration')!;
    expect(Number.isInteger(b.breakeven)).toBe(true);
    expect(ratioWith(lower, ctx, b.ref, b.breakeven!)!).toBeGreaterThanOrEqual(1);
    expect(ratioWith(lower, ctx, b.ref, b.breakeven! - 1)!).toBeLessThan(1);
  });

  it('finds the discount rate at which the ratio is 1:1', () => {
    // Ratio ≈ 1.46 at 5% and ≈ 0.59 at 100%, so 1:1 is crossed in between.
    const q15 = project({ outcomes: [outcomeA({ quantity: point(15) })] });
    const b = breakeven(q15, ctx).find((x) => x.ref.kind === 'discountRate')!;
    expect(b.breakeven!).toBeGreaterThan(0.05);
    expect(ratioWith(q15, ctx, { kind: 'discountRate' }, b.breakeven!)).toBeCloseTo(1, 6);
  });

  it('says when even a 100% discount rate keeps the ratio above 1:1', () => {
    const b = find({ kind: 'discountRate' });
    expect(b.breakeven).toBeNull();
    expect(b.stays).toBe('above');
  });

  it('says when no value of one assumption can bring the ratio to 1:1', () => {
    const two = project({ outcomes: [outcomeA({ quantity: point(30) }), outcomeA({ id: 'b' })] });
    // Outcome a alone is worth ≈ 2.9× the inputs, so even 100% deadweight on b keeps the ratio above 1:1.
    const b = breakeven(two, ctx).find((x) => x.ref.kind === 'outcome' && x.ref.outcomeId === 'b' && x.ref.param === 'deadweight')!;
    expect(b.breakeven).toBeNull();
    expect(b.stays).toBe('above');
  });

  it('is empty when there is no ratio', () => {
    expect(breakeven(project({ inputs: [] }), ctx)).toEqual([]);
    expect(calculate(project({ inputs: [] }), ctx).ratio).toBeNull();
  });
});
