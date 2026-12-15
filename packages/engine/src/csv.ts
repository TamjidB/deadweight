import type { Project, Range, Result } from './types';

const cell = (v: string | number | undefined): string => {
  const s = v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const range = (r: Range): string => `${r.low} / ${r.central} / ${r.high}`;
const pct = (r: Range): string => `${+(r.low * 100).toFixed(2)}% / ${+(r.central * 100).toFixed(2)}% / ${+(r.high * 100).toFixed(2)}%`;

export const IMPACT_MAP_COLUMNS = [
  'Stakeholder',
  'Outcome',
  'Indicator',
  'Indicator source',
  'Quality of Life domain',
  'Quantity (low / central / high)',
  'Duration, years (low / central / high)',
  'Financial proxy',
  'Proxy unit',
  'Proxy value (low / central / high)',
  'Proxy price year',
  'Proxy source',
  'Proxy source URL',
  'Deadweight',
  'Displacement',
  'Attribution',
  'Drop-off',
  'Rationale',
  'Present value, central',
  'Share of total value',
] as const;

/** The impact map as CSV, one row per outcome, with central present values from `central`. */
export function impactMapCsv(project: Project, central: Result): string {
  const rows: string[][] = [IMPACT_MAP_COLUMNS.map((c) => c)];
  for (const o of project.outcomes) {
    const r = central.outcomes.find((x) => x.outcomeId === o.id);
    const rationale = Object.entries(o.rationale ?? {})
      .filter(([, v]) => v && v.trim())
      .map(([k, v]) => `${k}: ${v}`)
      .join('; ');
    rows.push(
      [
        project.stakeholders.find((s) => s.id === o.stakeholderId)?.name ?? '',
        o.outcome,
        o.indicator,
        o.indicatorSource,
        o.qolDomain,
        range(o.quantity),
        range(o.duration),
        o.proxy?.description ?? 'Not valued',
        o.proxy?.unit,
        o.proxy ? range(o.proxy.value) : '',
        o.proxy?.priceYear,
        o.proxy ? [o.proxy.source.publisher, o.proxy.source.title, o.proxy.source.table].filter(Boolean).join(', ') : '',
        o.proxy?.source.url,
        pct(o.deadweight),
        pct(o.displacement),
        pct(o.attribution),
        pct(o.dropOff),
        rationale,
        r?.valued ? Math.round(r.presentValue) : '',
        r?.valued ? `${(r.share * 100).toFixed(1)}%` : '',
      ].map(cell),
    );
  }
  return `${rows.map((r) => r.join(',')).join('\r\n')}\r\n`;
}
