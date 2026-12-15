import { describe, expect, it } from 'vitest';
import { calculate, calculateScenario } from '../src/calculate';
import { cpiFactor, convertPrice } from '../src/money';
import { point } from '../src/range';
import { PV_A, ctx, outcomeA, project } from './fixtures';

describe('calculate', () => {
  it('matches a hand calculation: adjustments, drop-off from year 2, discounting from year 1', () => {
    const r = calculate(project(), ctx);
    const a = r.outcomes[0]!;
    expect(a.impactYear1).toBeCloseTo(600, 9);
    expect(a.undiscounted).toBeCloseTo(1050, 9);
    expect(a.presentValue).toBeCloseTo(PV_A, 9);
    expect(r.presentValue).toBeCloseTo(PV_A, 9);
    expect(r.inputsTotal).toBe(1000);
    expect(r.npv).toBeCloseTo(PV_A - 1000, 9);
    expect(r.ratio).toBeCloseTo(PV_A / 1000, 9);
  });

  it('discounts year 1', () => {
    const p = project({
      outcomes: [outcomeA({ duration: point(1), deadweight: point(0), attribution: point(0), dropOff: point(0) })],
    });
    expect(calculate(p, ctx).presentValue).toBeCloseTo(1000 / 1.05, 9);
  });

  it('converts proxies to the project price year with the CPI', () => {
    expect(cpiFactor(2023, 2025, ctx.cpi)).toBeCloseTo(1.1, 12);
    expect(convertPrice(100, 2023, 2025, ctx.cpi)).toBeCloseTo(110, 9);
    expect(cpiFactor(2019, 2025, ctx.cpi)).toBeNull();

    const base = outcomeA();
    const p = project({ outcomes: [outcomeA({ proxy: { ...base.proxy!, priceYear: 2023 } })] });
    const r = calculate(p, ctx);
    expect(r.outcomes[0]!.proxyValue).toBeCloseTo(110, 9);
    expect(r.presentValue).toBeCloseTo(PV_A * 1.1, 9);
  });

  it('reports outcomes without a proxy but gives them no value', () => {
    const p = project({ outcomes: [outcomeA(), outcomeA({ id: 'b', proxy: null })] });
    const r = calculate(p, ctx);
    expect(r.outcomes[1]).toMatchObject({ outcomeId: 'b', valued: false, presentValue: 0 });
    expect(r.presentValue).toBeCloseTo(PV_A, 9);
  });

  it('has no ratio when there are no inputs', () => {
    const r = calculate(project({ inputs: [] }), ctx);
    expect(r.ratio).toBeNull();
    expect(r.npv).toBeCloseTo(PV_A, 9);
  });

  it('gives shares of total value that sum to 1', () => {
    const p = project({ outcomes: [outcomeA(), outcomeA({ id: 'b', quantity: point(30) })] });
    const r = calculate(p, ctx);
    expect(r.outcomes.reduce((s, o) => s + o.share, 0)).toBeCloseTo(1, 12);
    expect(r.outcomes[1]!.share).toBeCloseTo(0.75, 12);
  });

  it('lowers present value as the discount rate rises', () => {
    const low = calculate(project({ discountRate: point(0.03) }), ctx).presentValue;
    const high = calculate(project({ discountRate: point(0.07) }), ctx).presentValue;
    expect(high).toBeLessThan(low);
  });
});

describe('scenarios', () => {
  const ranged = project({
    discountRate: { low: 0.03, central: 0.05, high: 0.07 },
    outcomes: [
      outcomeA({
        quantity: { low: 8, central: 10, high: 12 },
        duration: { low: 2, central: 3, high: 4 },
        deadweight: { low: 0.1, central: 0.2, high: 0.3 },
        dropOff: { low: 0.4, central: 0.5, high: 0.6 },
      }),
    ],
  });

  it('orders conservative ≤ central ≤ optimistic', () => {
    const c = calculateScenario(ranged, ctx, 'conservative').ratio!;
    const m = calculateScenario(ranged, ctx, 'central').ratio!;
    const o = calculateScenario(ranged, ctx, 'optimistic').ratio!;
    expect(c).toBeLessThan(m);
    expect(m).toBeLessThan(o);
  });

  it('takes the value-lowering end of every range in the conservative scenario', () => {
    const r = calculateScenario(ranged, ctx, 'conservative');
    // 8 × 100 × 0.7 × 1 × 0.75 = 420; drop-off 60%: 420, 168; discounted at 7%.
    const expected = 420 / 1.07 + 168 / 1.07 ** 2;
    expect(r.discountRate).toBe(0.07);
    expect(r.presentValue).toBeCloseTo(expected, 9);
  });
});
