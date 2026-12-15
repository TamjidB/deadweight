import { rangeFor, type Proxy } from '@deadweight/engine';
import { proxyLibrary, type LibraryProxy } from './data';
import { cents, money } from './format';

/** Words that say nothing about which figure fits: "Fewer days in provincial custody" is about custody. */
const STOP = new Set(
  'a an the and or of in on for to with at by from into out off their them they its it is are be been was were has have had who what when how fewer more less lower higher reduced reduce reduces increase increased increases better improved improve improves feel feels get gets got stay stays keep keeps people person each per year years day days time times number new'.split(
    ' ',
  ),
);

const stem = (w: string): string => {
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
};

/** Lowercase word stems, accents folded, stop words dropped. */
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP.has(w))
    .map(stem);
}

interface Indexed {
  entry: LibraryProxy;
  /** Each "fits" phrase as its words. */
  phrases: string[][];
  fitWords: Set<string>;
  allWords: Set<string>;
}

const index: Indexed[] = proxyLibrary.map((entry) => {
  const phrases = entry.fits.map(words).filter((p) => p.length > 0);
  const fitWords = new Set(phrases.flat());
  const allWords = new Set([...fitWords, ...words(`${entry.description} ${entry.counts} ${entry.source.publisher ?? ''}`)]);
  return { entry, phrases, fitWords, allWords };
});

const matchesTyped = (q: string, set: Set<string>): boolean => set.has(q) || (q.length >= 3 && [...set].some((w) => w.startsWith(q)));

/** Figures whose words cover every word typed, best first. A word matches the start of a longer one, so "emerg" finds "emergency". */
export function searchFigures(query: string): LibraryProxy[] {
  const qs = words(query);
  if (!qs.length) return [];
  return index
    .filter((x) => qs.every((q) => matchesTyped(q, x.allWords)))
    .map((x, i) => ({ x, i, score: qs.filter((q) => matchesTyped(q, x.fitWords)).length }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map(({ x }) => x.entry);
}

/** Figures that fit an outcome as written: every word of one of a figure's "fits" phrases appears in it. */
export function suggestFigures(outcome: string, limit = 3): LibraryProxy[] {
  const said = new Set(words(outcome));
  if (!said.size) return [];
  return index
    .map((x, i) => ({ x, i, score: x.phrases.filter((p) => p.every((w) => said.has(w))).reduce((s, p) => s + p.length, 0) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, limit)
    .map(({ x }) => x.entry);
}

export const libraryEntry = (id: string | undefined): LibraryProxy | undefined => (id ? proxyLibrary.find((p) => p.id === id) : undefined);

/** The figure as stored in a project: library bookkeeping removed. */
export function projectProxy(entry: LibraryProxy): Proxy {
  const { id, period: _period, area: _area, counts: _counts, fits: _fits, derive: _derive, ...rest } = structuredClone(entry);
  return { ...rest, libraryId: id };
}

/** Dollar figures under $100 keep their cents: $30.77 an hour. */
export const figureMoney = (v: number): string => (Math.abs(v) < 100 ? cents(v) : money(v));

export interface IncomeInputs {
  hoursPerWeek: number;
  /** Share of gross pay kept after taxes and lost income support, 0 to 1. */
  kept: number;
}

export const WEEKS_PER_YEAR = 52;

/** For scale, next to the share kept: what a person leaving social assistance can lose. */
export const assistanceNote = (a: LibraryProxy): string =>
  `In Ontario in ${a.period}, a single adult considered employable could get ${money(a.value.central)} a year in welfare income (${a.source.publisher}).`;

export const incomeGain = (entry: LibraryProxy, i: IncomeInputs): number =>
  Math.round(entry.value.central * i.hoursPerWeek * WEEKS_PER_YEAR * i.kept);

export function incomeProxy(entry: LibraryProxy, i: IncomeInputs, assistance?: LibraryProxy): Proxy {
  const gain = incomeGain(entry, i);
  const pct = `${Math.round(i.kept * 100)}%`;
  const support = assistance ? ` ${assistanceNote(assistance)}` : '';
  return {
    description: `Yearly income gain: ${i.hoursPerWeek} hours a week at ${figureMoney(entry.value.central)} an hour, after taxes and lost support`,
    unit: 'per person per year',
    value: rangeFor(gain, 'fairly', 'money'),
    priceYear: entry.priceYear,
    source: structuredClone(entry.source),
    caveat: `${entry.source.publisher}, ${entry.description} (${entry.period}): ${figureMoney(entry.value.central)} an hour. ${figureMoney(entry.value.central)} × ${i.hoursPerWeek} hours × ${WEEKS_PER_YEAR} weeks, keeping ${pct} after taxes and lost income support, which is an estimate.${support}`,
  };
}

/** The city a rent figure is for: "Average market rent, one-bedroom apartment, Toronto" is for Toronto. */
export const rentPlace = (entry: LibraryProxy): string => entry.description.split(', ').at(-1) ?? '';

export const rentGap = (entry: LibraryProxy, paidPerMonth: number): number => Math.round(Math.max(0, entry.value.central - paidPerMonth) * 12);

export function rentProxy(entry: LibraryProxy, paidPerMonth: number): Proxy {
  const gap = rentGap(entry, paidPerMonth);
  return {
    description: `Rent saved compared with an average one-bedroom in ${rentPlace(entry)}`,
    unit: 'per household per year',
    value: rangeFor(gap, 'fairly', 'money'),
    priceYear: entry.priceYear,
    source: structuredClone(entry.source),
    caveat: `Worked out from CMHC’s average one-bedroom rent in ${rentPlace(entry)} (${entry.period}): (${money(entry.value.central)} − ${money(paidPerMonth)} your tenants pay) × 12 months. If your homes are a different size, use your own figure. ${entry.caveat ?? ''}`.trim(),
  };
}
