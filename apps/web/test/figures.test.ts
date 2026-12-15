import { describe, expect, it } from 'vitest';
import { validateProject, type Project } from '@deadweight/engine';
import proxiesFile from '../../../data/proxies.json';
import exampleFile from '../../../data/examples/supportive-housing.json';
import { cpi, figureAreas, proxyLibrary } from '../src/data';
import {
  incomeGain,
  incomeProxy,
  libraryEntry,
  projectProxy,
  rentGap,
  rentProxy,
  searchFigures,
  suggestFigures,
  words,
} from '../src/figures';

const ids = (list: { id: string }[]) => list.map((e) => e.id);
const entry = (id: string) => {
  const e = libraryEntry(id);
  if (!e) throw new Error(`no figure ${id}`);
  return e;
};

describe('figure library', () => {
  it('has unique ids', () => {
    expect(new Set(ids(proxyLibrary)).size).toBe(proxyLibrary.length);
  });

  it.each(proxyLibrary.map((e) => [e.id, e] as const))('%s is cited, explained and usable', (_id, e) => {
    expect(e.description.trim()).not.toBe('');
    expect(e.unit).toMatch(/^per /);
    expect(e.counts.trim()).not.toBe('');
    expect(e.fits.length).toBeGreaterThan(0);
    expect(Object.keys(figureAreas)).toContain(e.area);
    expect(e.source.title.trim()).not.toBe('');
    expect(e.source.url).toMatch(/^https:\/\//);
    expect(e.source.publisher?.trim()).toBeTruthy();
    expect(e.caveat?.trim()).toBeTruthy();
    expect(e.period?.trim()).toBeTruthy();
    expect(e.value.central).toBeGreaterThan(0);
    expect(e.value.low).toBeLessThanOrEqual(e.value.central);
    expect(e.value.central).toBeLessThanOrEqual(e.value.high);
    expect(cpi.values[String(e.priceYear) as keyof typeof cpi.values]).toBeGreaterThan(0);
    if (e.derive === 'hourly-wage') expect(e.unit).toBe('per hour');
    if (e.derive === 'monthly-rent') expect(e.unit).toBe('per month');
    if (e.unit === 'per hour' || e.unit === 'per month') expect(e.derive).toBeTruthy();
  });

  it('puts at least one figure in every area', () => {
    for (const area of Object.keys(figureAreas)) expect(proxyLibrary.some((e) => e.area === area), area).toBe(true);
  });

  it('links every refreshed figure to its Statistics Canada series', () => {
    for (const p of proxiesFile.proxies.filter((x) => 'statcan' in x)) {
      expect(p.source.publisher, p.id).toBe('Statistics Canada');
      expect(p.source.vector, p.id).toMatch(/^v\d+$/);
    }
  });
});

describe('searching figures', () => {
  it('matches the start of a word, so a half-typed search works', () => {
    expect(ids(searchFigures('emerg'))).toEqual(['ed-visit-direct', 'ed-visit-full', 'shelter-night-toronto']);
  });

  it('needs every word typed to match', () => {
    expect(ids(searchFigures('rent toronto'))).toEqual(['rent-1br-toronto']);
    expect(ids(searchFigures('community wage'))).toEqual(['wage-community-services']);
  });

  it('ignores accents and case', () => {
    expect(ids(searchFigures('MONTREAL'))).toEqual(['rent-1br-montreal']);
    expect(ids(searchFigures('Montréal'))).toEqual(['rent-1br-montreal']);
  });

  it('finds nothing for nothing', () => {
    expect(searchFigures('')).toEqual([]);
    expect(searchFigures('the of')).toEqual([]);
    expect(searchFigures('xylophone')).toEqual([]);
  });

  it('drops filler words and plurals', () => {
    expect(words('Fewer days in custody')).toEqual(['custody']);
    expect(words('Volunteers')).toEqual(['volunteer']);
  });
});

describe('suggesting figures for an outcome', () => {
  it.each([
    ['Fewer emergency room visits', 'ed-visit-direct'],
    ['Fewer days in provincial custody', 'custody-provincial-day'],
    ['Finish high school', 'earnings-gap-high-school'],
    ['Leave social assistance for work', 'social-assistance-ontario-single'],
    ['Fewer nights in a shelter', 'shelter-night-toronto'],
    ['Find a job', 'wage-median-hourly'],
  ])('suggests a fitting figure for “%s”', (outcome, id) => {
    expect(ids(suggestFigures(outcome))).toContain(id);
  });

  it('puts the closest fit first', () => {
    expect(suggestFigures('Fewer days in provincial custody')[0]?.id).toBe('custody-provincial-day');
  });

  it('suggests nothing rather than a poor fit', () => {
    expect(suggestFigures('Feel safe and settled at home')).toEqual([]);
    expect(suggestFigures('')).toEqual([]);
  });

  it('suggests three at most', () => {
    expect(suggestFigures('Volunteers give their time').length).toBe(3);
  });
});

describe('using a figure', () => {
  it('stores a library figure without the library’s bookkeeping', () => {
    const p = projectProxy(entry('ed-visit-direct'));
    expect(p.libraryId).toBe('ed-visit-direct');
    for (const key of ['id', 'area', 'fits', 'counts', 'derive', 'period']) expect(p).not.toHaveProperty(key);
    const project = structuredClone(exampleFile) as Project;
    project.outcomes[0]!.proxy = p;
    expect(validateProject(project)).toEqual([]);
  });

  it('turns an hourly wage into a yearly income gain', () => {
    const wage = entry('wage-community-services');
    const inputs = { hoursPerWeek: 20, kept: 0.5 };
    const gain = Math.round(wage.value.central * 20 * 52 * 0.5);
    expect(incomeGain(wage, inputs)).toBe(gain);

    const p = incomeProxy(wage, inputs, entry('social-assistance-ontario-single'));
    expect(p.libraryId).toBeUndefined();
    expect(p.unit).toBe('per person per year');
    expect(p.value.central).toBe(gain);
    expect(p.value.low).toBeLessThan(gain);
    expect(p.value.high).toBeGreaterThan(gain);
    expect(p.priceYear).toBe(wage.priceYear);
    expect(p.source.url).toBe(wage.source.url);
    expect(p.caveat).toContain('× 20 hours × 52 weeks');
    expect(p.caveat).toContain('In Ontario');
  });

  it('values below-market rent as the gap, never less than nothing', () => {
    const rent = entry('rent-1br-toronto');
    expect(rentGap(rent, 950)).toBe(Math.round((rent.value.central - 950) * 12));
    expect(rentGap(rent, rent.value.central + 500)).toBe(0);

    const p = rentProxy(rent, 950);
    expect(p.unit).toBe('per household per year');
    expect(p.value.central).toBe(rentGap(rent, 950));
    expect(p.description).toContain('Toronto');
  });
});
