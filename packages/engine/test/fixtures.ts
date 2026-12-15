import { point } from '../src/range';
import type { CalcContext, Outcome, Project } from '../src/types';

export const ctx: CalcContext = { cpi: { '2023': 100, '2024': 105, '2025': 110 } };

/**
 * Hand-checkable outcome: 10 units × $100 × (1 − 20%) × (1 − 0%) × (1 − 25%) = $600 in year 1,
 * halving each year for three years: 600, 300, 150.
 */
export const outcomeA = (over: Partial<Outcome> = {}): Outcome => ({
  id: 'a',
  stakeholderId: 's1',
  outcome: 'Outcome A',
  indicator: 'Indicator A',
  quantity: point(10),
  duration: point(3),
  proxy: {
    description: 'Proxy A',
    unit: 'per person',
    value: point(100),
    priceYear: 2025,
    source: { title: 'Test source' },
  },
  deadweight: point(0.2),
  displacement: point(0),
  attribution: point(0.25),
  dropOff: point(0.5),
  rationale: { displacement: 'No one else offers this service locally.' },
  ...over,
});

export const project = (over: Partial<Project> = {}): Project => ({
  schema: 1,
  title: 'Test project',
  type: 'forecast',
  priceYear: 2025,
  discountRate: point(0.05),
  stakeholders: [{ id: 's1', name: 'Participants', involvement: 'Interviews' }],
  inputs: [{ id: 'i1', description: 'Grant', amount: 1000, inKind: false }],
  outcomes: [outcomeA()],
  ...over,
});

/** 600/1.05 + 300/1.05² + 150/1.05³ */
export const PV_A = 600 / 1.05 + 300 / 1.05 ** 2 + 150 / 1.05 ** 3;
