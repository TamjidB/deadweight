import type { Adjustment, Confidence, OutcomeParam } from '@deadweight/engine';

/** The five columns of the logic model, which are also the five steps. */
export const STEPS = [
  { id: 'in', n: 1, title: 'What goes in', short: 'In' },
  { id: 'who', n: 2, title: 'Who changes', short: 'Who' },
  { id: 'what', n: 3, title: 'What changes', short: 'What' },
  { id: 'anyway', n: 4, title: 'What would have happened anyway', short: 'Anyway' },
  { id: 'result', n: 5, title: 'What it adds up to', short: 'Result' },
] as const;

export type StepId = (typeof STEPS)[number]['id'];

export interface Term {
  name: string;
  text: string;
}

export const ADJUSTMENT_PLAIN: Record<Adjustment, { question: string; short: string; term: Term; zero: string }> = {
  deadweight: {
    question: 'Without the program, how much of this would have happened anyway?',
    short: 'Would have happened anyway',
    term: {
      name: 'Deadweight',
      text: 'The share that would have happened without you. Local trends, waiting lists and comparison groups are good evidence.',
    },
    zero: '0% says none of it would have happened without the program.',
  },
  displacement: {
    question: 'How much of this just moved the problem onto someone else?',
    short: 'Moved elsewhere',
    term: {
      name: 'Displacement',
      text: 'The share that came at someone else’s expense: a job another person would have had, or a problem moved down the street.',
    },
    zero: '0% says no one else lost out.',
  },
  attribution: {
    question: 'How much of the change is down to other people or organizations?',
    short: 'Down to others',
    term: {
      name: 'Attribution',
      text: 'The share that belongs to partners, families, other services or funders working with the same people.',
    },
    zero: '0% says no one else contributed.',
  },
  dropOff: {
    question: 'Each year after the first, how much of the change fades?',
    short: 'Fades over time',
    term: {
      name: 'Drop-off',
      text: 'How much of the outcome is lost each year after the first, as the rest of life takes over.',
    },
    zero: '0% says the change does not fade at all.',
  },
};

/** How an assumption reads inside a sentence about one outcome. */
export const PARAM_PLAIN: Record<OutcomeParam, string> = {
  quantity: 'how many a year',
  duration: 'how long it lasts',
  proxyValue: 'what each is worth',
  deadweight: 'would have happened anyway',
  displacement: 'moved elsewhere',
  attribution: 'down to others',
  dropOff: 'fades each year',
};

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  sure: 'Sure',
  fairly: 'Fairly sure',
  rough: 'Rough guess',
};

export const TERMS = {
  inputs: {
    name: 'Inputs',
    text: 'The ratio divides by this total. Leave out donated time, goods or space and the ratio looks better than it is.',
  },
  type: {
    name: 'Forecast or evaluative',
    text: 'A forecast estimates value before or during a program and must never be reported as a result. An evaluative SROI values change that has already happened, from evidence.',
  },
  stakeholders: {
    name: 'Stakeholders',
    text: 'The first principle of SROI is to involve the people who experience the change. Ask them what changed; don’t decide for them.',
  },
  outcome: {
    name: 'Outcome',
    text: 'A change in someone’s life, written from their side: “feel safe at home”, not “received a home visit”.',
  },
  indicator: {
    name: 'Indicator',
    text: 'How you would know the outcome happened: a survey answer, a record, a count.',
  },
  quantity: {
    name: 'Quantity',
    text: 'How many people, days or visits experience the change each year. Count the change, not the activity.',
  },
  duration: {
    name: 'Duration',
    text: 'How many years the change lasts. Long durations drive the ratio, so be ready to show evidence.',
  },
  proxy: {
    name: 'Financial proxy',
    text: 'A dollar figure that stands in for the value of the change. Every figure is converted to one year’s prices with the Consumer Price Index.',
  },
  ratio: {
    name: 'SROI ratio',
    text: 'Present value of the outcomes divided by the inputs. Ratios rest on their own stakeholders and judgments, so compare a project with itself over time, not with others.',
  },
} satisfies Record<string, Term>;
