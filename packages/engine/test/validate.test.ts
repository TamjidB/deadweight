import { describe, expect, it } from 'vitest';
import { calculate } from '../src/calculate';
import { impactMapCsv } from '../src/csv';
import { point } from '../src/range';
import { parseProject, validateProject } from '../src/validate';
import { ctx, outcomeA, project } from './fixtures';

describe('validateProject', () => {
  it('accepts a well-formed project', () => {
    expect(validateProject(project())).toEqual([]);
  });

  it('rejects unordered ranges, fractions over 100%, part years and unknown stakeholders', () => {
    const problems = validateProject(
      project({
        outcomes: [
          outcomeA({
            quantity: { low: 12, central: 10, high: 14 },
            deadweight: point(1.2),
            duration: point(2.5),
            stakeholderId: 'nobody',
          }),
        ],
      }),
    );
    const paths = problems.map((p) => p.path);
    expect(paths).toContain('outcomes[0].quantity');
    expect(paths).toContain('outcomes[0].deadweight');
    expect(paths).toContain('outcomes[0].duration');
    expect(paths).toContain('outcomes[0].stakeholderId');
  });

  it('rejects duplicate ids', () => {
    const problems = validateProject(project({ outcomes: [outcomeA(), outcomeA()] }));
    expect(problems.some((p) => p.message.includes('duplicate'))).toBe(true);
  });
});

describe('parseProject', () => {
  it('reports missing fields instead of throwing', () => {
    const { project: p, problems } = parseProject({ title: 'x' });
    expect(p).toBeNull();
    expect(problems.map((x) => x.path)).toContain('outcomes');
  });

  it('round-trips a saved project', () => {
    const { project: p, problems } = parseProject(JSON.parse(JSON.stringify(project())));
    expect(problems).toEqual([]);
    expect(p?.title).toBe('Test project');
  });
});

describe('impactMapCsv', () => {
  it('writes one row per outcome and escapes commas and quotes', () => {
    const p = project({ outcomes: [outcomeA({ outcome: 'Feel safe, "at home"' }), outcomeA({ id: 'b', proxy: null })] });
    const csv = impactMapCsv(p, calculate(p, ctx));
    const lines = csv.trim().split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('"Feel safe, ""at home"""');
    expect(lines[1]).toContain('20% / 20% / 20%');
    expect(lines[2]).toContain('Not valued');
  });
});
