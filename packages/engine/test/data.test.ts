import { describe, expect, it } from 'vitest';
import cpiFile from '../../../data/cpi-canada.json';
import ratesFile from '../../../data/discount-rates.json';
import proxiesFile from '../../../data/proxies.json';
import example from '../../../data/examples/supportive-housing.json';
import { analyse } from '../src/analyse';
import { validateProject } from '../src/validate';
import type { CalcContext, Project } from '../src/types';

const ctx: CalcContext = { cpi: cpiFile.values };
const project = example as Project;

describe('shipped data', () => {
  it('has a CPI value for every starter proxy price year and the example price year', () => {
    for (const p of proxiesFile.proxies) expect(ctx.cpi[String(p.priceYear)], p.id).toBeGreaterThan(0);
    expect(ctx.cpi[String(project.priceYear)]).toBeGreaterThan(0);
    expect(ctx.cpi['2002']).toBe(100);
  });

  it('uses the Treasury Board rates as the default discount range', () => {
    expect(ratesFile.default).toEqual({ low: 0.026, central: 0.03, high: 0.07 });
    expect(ratesFile.rates.find((r) => r.id === ratesFile.reference)?.rate).toBe(0.07);
  });
});

describe('example project', () => {
  const a = analyse(project, ctx);

  it('is valid', () => {
    expect(validateProject(project)).toEqual([]);
  });

  it('returns more than it costs at central values, but not in the conservative scenario', () => {
    expect(a.central.ratio!).toBeGreaterThan(1);
    expect(a.conservative.ratio!).toBeLessThan(1);
    expect(a.optimistic.ratio!).toBeGreaterThan(a.central.ratio!);
    expect(a.atReferenceRate.ratio!).toBeLessThan(a.central.ratio!);
  });

  it('demonstrates the checks it was built to show', () => {
    const ids = a.checks.map((c) => c.id);
    expect(ids).toContain('concentration');
    expect(ids).toContain('range-crosses-one');
    expect(ids).toContain('proxy-no-source');
    expect(ids).toContain('proxy-caveat');
    expect(ids).toContain('not-valued');
    expect(ids).toContain('stakeholder-not-involved');
    expect(ids).not.toContain('unexplained-zero');
    expect(a.notValued).toEqual(['settled']);
  });
});
