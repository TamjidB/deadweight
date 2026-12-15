const dollars0 = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
const dollars2 = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  currencyDisplay: 'narrowSymbol',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const whole = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 });

/** Whole dollars, or cents for small amounts such as hourly wages. */
export const money = (v: number): string => (Math.abs(v) < 100 && !Number.isInteger(v) ? dollars2 : dollars0).format(v);

const compactDollars = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  currencyDisplay: 'narrowSymbol',
  notation: 'compact',
  maximumSignificantDigits: 3,
});

/** Short money for tight spaces: "$215K". */
export const moneyShort = (v: number): string => compactDollars.format(v);

/** Always to the cent: "$1.39". */
export const cents = (v: number): string => dollars2.format(v);

export const count = (v: number): string => (Math.abs(v) < 10 && !Number.isInteger(v) ? oneDecimal : whole).format(v);

export const percent = (v: number): string => `${+(v * 100).toFixed(1)}%`;

export const ratio = (v: number | null): string => (v === null ? 'n/a' : `${v.toFixed(2)} : 1`);

export const years = (v: number): string => `${v} ${v === 1 ? 'year' : 'years'}`;

export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

export function download(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const slug = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60) || 'project';
