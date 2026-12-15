/**
 * Minimal client for Statistics Canada's Web Data Service (WDS).
 * https://www.statcan.gc.ca/en/developers/wds
 */

export const WDS_URL = 'https://www150.statcan.gc.ca/t1/wds/rest/getDataFromCubePidCoordAndLatestNPeriods';

export interface SeriesRequest {
  productId: number;
  /** Ten dot-separated member ids, e.g. "2.2.0.0.0.0.0.0.0.0". */
  coordinate: string;
  latestN: number;
}

export interface SeriesPoint {
  /** Reference period start year, e.g. 2023 for "2023-01-01" (or fiscal 2023/2024). */
  year: number;
  value: number;
}

export interface Series {
  productId: number;
  coordinate: string;
  vector: string;
  points: SeriesPoint[];
}

/** 18100005 → "18-10-0005-01", the table number Statistics Canada prints. */
export function tableNumber(productId: number): string {
  const s = String(productId).padStart(8, '0');
  return `${s.slice(0, 2)}-${s.slice(2, 4)}-${s.slice(4, 8)}-01`;
}

/** Link to the table viewer on statcan.gc.ca. */
export function tableUrl(productId: number): string {
  return `https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=${productId}01`;
}

/** "2023/2024 fiscal year" for fiscal tables, "2023" otherwise. */
export function periodLabel(year: number, fiscal: boolean): string {
  return fiscal ? `${year}/${year + 1} fiscal year` : String(year);
}

interface WdsDataPoint {
  refPer: string;
  value: number | null;
  scalarFactorCode?: number;
}

interface WdsItem {
  status: string;
  object?: {
    productId: number;
    coordinate: string;
    vectorId: number;
    vectorDataPoint: WdsDataPoint[];
  };
}

/** Parses a WDS response. Throws if any requested series failed, so a bad fetch never writes data. */
export function parseWdsResponse(json: unknown): Series[] {
  if (!Array.isArray(json)) throw new Error('WDS: expected an array response');
  return (json as WdsItem[]).map((item, i) => {
    if (item.status !== 'SUCCESS' || !item.object) throw new Error(`WDS: request ${i} failed (${item.status})`);
    const o = item.object;
    const points: SeriesPoint[] = [];
    for (const p of o.vectorDataPoint) {
      if (p.value === null || !Number.isFinite(p.value)) continue;
      const year = Number(p.refPer.slice(0, 4));
      if (!Number.isInteger(year)) throw new Error(`WDS: unexpected reference period "${p.refPer}"`);
      points.push({ year, value: p.value * 10 ** (p.scalarFactorCode ?? 0) });
    }
    return { productId: o.productId, coordinate: o.coordinate, vector: `v${o.vectorId}`, points };
  });
}

export const seriesKey = (productId: number, coordinate: string): string => `${productId}|${coordinate}`;

/** WDS does not return series in request order, so look them up by table and coordinate. */
export function indexSeries(series: Series[]): Map<string, Series> {
  return new Map(series.map((s) => [seriesKey(s.productId, s.coordinate), s]));
}

export async function fetchSeries(requests: SeriesRequest[], userAgent: string): Promise<Series[]> {
  const res = await fetch(WDS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': userAgent },
    body: JSON.stringify(requests),
  });
  if (!res.ok) throw new Error(`WDS: ${res.status} ${res.statusText}`);
  return parseWdsResponse(await res.json());
}
