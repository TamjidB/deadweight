import { describe, expect, it } from 'vitest';
import { calculateScenario } from '../src/calculate';
import { runChecks } from '../src/checks';
import { point } from '../src/range';
import type { Project } from '../src/types';
import { ctx, outcomeA, project } from './fixtures';

const checksFor = (p: Project) =>
  runChecks(p, ctx, calculateScenario(p, ctx, 'central'), calculateScenario(p, ctx, 'conservative'));
const ids = (p: Project) => checksFor(p).map((c) => c.id);

describe('checks', () => {
  it('flags a 0% adjustment with no rationale as a claim', () => {
    const p = project({ outcomes: [outcomeA({ rationale: {} })] });
    const c = checksFor(p).find((x) => x.id === 'unexplained-zero');
    expect(c?.level).toBe('claim');
    expect(c?.message).toMatch(/displacement is 0%/);
  });

  it('accepts a 0% adjustment that is explained', () => {
    expect(ids(project())).not.toContain('unexplained-zero');
  });

  it('flags a multi-year outcome with no drop-off', () => {
    expect(ids(project({ outcomes: [outcomeA({ dropOff: point(0) })] }))).toContain('no-drop-off');
    expect(ids(project({ outcomes: [outcomeA({ dropOff: point(0), duration: point(1) })] }))).not.toContain('no-drop-off');
  });

  it('flags long durations and outcomes with no ranges', () => {
    const all = ids(project({ outcomes: [outcomeA({ duration: point(8) })] }));
    expect(all).toContain('long-duration');
    expect(all).toContain('no-range');
  });

  it('flags value concentrated in one outcome', () => {
    const p = project({ outcomes: [outcomeA(), outcomeA({ id: 'b', quantity: point(40) })] });
    const c = checksFor(p).find((x) => x.id === 'concentration');
    expect(c?.outcomeId).toBe('b');
  });

  it('flags a ratio range that crosses 1:1', () => {
    const p = project({ outcomes: [outcomeA({ quantity: { low: 5, central: 20, high: 25 } })] });
    expect(ids(p)).toContain('range-crosses-one');
  });

  it('flags missing inputs, missing CPI years and missing sources', () => {
    const base = outcomeA();
    const p = project({
      inputs: [],
      outcomes: [outcomeA({ proxy: { ...base.proxy!, priceYear: 1999, source: { title: '' } } })],
    });
    const all = ids(p);
    expect(all).toContain('no-inputs');
    expect(all).toContain('missing-cpi');
    expect(all).toContain('proxy-no-source');
  });

  it('notes unvalued outcomes, all-cash inputs and stakeholders not involved', () => {
    const p = project({
      stakeholders: [
        { id: 's1', name: 'Participants' },
        { id: 's2', name: 'Families', involvement: 'Focus group' },
      ],
      outcomes: [outcomeA(), outcomeA({ id: 'b', proxy: null })],
    });
    const all = ids(p);
    expect(all).toContain('not-valued');
    expect(all).toContain('no-in-kind');
    expect(all).toContain('stakeholder-not-involved');
    expect(all).toContain('stakeholder-no-outcomes');
  });

  it('names untitled outcomes readably', () => {
    const p = project({ outcomes: [outcomeA({ outcome: '  ', rationale: {} })] });
    const c = checksFor(p).find((x) => x.id === 'unexplained-zero');
    expect(c?.message).toMatch(/^Participants: Untitled outcome: displacement/);
  });

  it('lists claims before warnings before notes', () => {
    const p = project({ stakeholders: [{ id: 's1', name: 'Participants' }], outcomes: [outcomeA({ rationale: {}, duration: point(8) })] });
    const levels = checksFor(p).map((c) => c.level);
    expect(levels).toEqual([...levels].sort((a, b) => ['claim', 'warning', 'note'].indexOf(a) - ['claim', 'warning', 'note'].indexOf(b)));
    expect(levels[0]).toBe('claim');
  });
});
