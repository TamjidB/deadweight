/**
 * Refresh the Statistics Canada data in data/:
 *
 *   npm run data:fetch
 *
 * Writes data/cpi-canada.json and refreshes every proxy in data/proxies.json that has a
 * `statcan` block. A file is only rewritten when something other than its retrieval time changed.
 * Fails without writing if a request fails or the CPI series looks wrong.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchSeries, indexSeries, periodLabel, seriesKey, tableNumber, tableUrl, type SeriesRequest } from './statcan.ts';

const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data');
const USER_AGENT = 'deadweight-data-refresh/0.1 (open-source social return on investment calculator)';

const CPI_REQUEST: SeriesRequest = { productId: 18100005, coordinate: '2.2.0.0.0.0.0.0.0.0', latestN: 40 };
const MIN_CPI_YEARS = 25;

interface StatcanRef {
  productId: number;
  coordinate: string;
  /** The table reports fiscal years (April to March). */
  fiscal?: boolean;
}

interface ProxyEntry {
  id: string;
  value: { low: number; central: number; high: number };
  priceYear: number;
  period?: string;
  source: { table?: string; url?: string; vector?: string };
  statcan?: StatcanRef;
  [key: string]: unknown;
}

interface ProxiesFile {
  meta: { retrievedAt?: string; [key: string]: unknown };
  proxies: ProxyEntry[];
}

const stripRetrieved =(data: { meta: object }): string => {
  const { retrievedAt: _ignored, ...meta } = data.meta as { retrievedAt?: string };
  return JSON.stringify({ ...data, meta });
};

async function writeJson<T extends { meta: object }>(file: string, data: T): Promise<void> {
  const target = path.join(DATA_DIR, file);
  const shown = path.relative(process.cwd(), target);
  try {
    const existing = JSON.parse(await readFile(target, 'utf8')) as { meta: object };
    if (stripRetrieved(existing) === stripRetrieved(data)) {
      console.log(`unchanged ${shown}`);
      return;
    }
  } catch {
    // No existing file: write a fresh one.
  }
  await writeFile(target, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`wrote ${shown}`);
}

async function fetchCpi(): Promise<void> {
  const [series] = await fetchSeries([CPI_REQUEST], USER_AGENT);
  if (!series || series.points.length < MIN_CPI_YEARS) {
    throw new Error(`CPI: got ${series?.points.length ?? 0} years (expected ≥ ${MIN_CPI_YEARS}).`);
  }
  const base = series.points.find((p) => p.year === 2002);
  if (!base || Math.abs(base.value - 100) > 0.05) throw new Error('CPI: 2002 is not 100. Has the base year changed?');

  const values = Object.fromEntries(series.points.map((p) => [String(p.year), p.value]));
  const years = series.points.map((p) => p.year);
  console.log(`CPI: ${years.length} years, ${Math.min(...years)}–${Math.max(...years)}`);
  await writeJson('cpi-canada.json', {
    meta: {
      name: 'Consumer Price Index, annual average, not seasonally adjusted: Canada, all-items',
      publisher: 'Statistics Canada',
      table: tableNumber(CPI_REQUEST.productId),
      vector: series.vector,
      base: '2002=100',
      url: tableUrl(CPI_REQUEST.productId),
      licence: 'Statistics Canada Open Licence',
      retrievedAt: new Date().toISOString(),
    },
    values,
  });
}

async function refreshProxies(): Promise<void> {
  const file = path.join(DATA_DIR, 'proxies.json');
  const data = JSON.parse(await readFile(file, 'utf8')) as ProxiesFile;
  const linked = data.proxies.filter((p) => p.statcan);
  const series = await fetchSeries(
    linked.map((p) => ({ productId: p.statcan!.productId, coordinate: p.statcan!.coordinate, latestN: 1 })),
    USER_AGENT,
  );

  const byKey = indexSeries(series);
  for (const p of linked) {
    const s = byKey.get(seriesKey(p.statcan!.productId, p.statcan!.coordinate));
    if (!s) throw new Error(`Proxy ${p.id}: series not in the response`);
    const latest = s.points.at(-1);
    if (!latest) throw new Error(`Proxy ${p.id}: no data returned`);
    const fiscal = p.statcan!.fiscal ?? false;
    p.value = { low: latest.value, central: latest.value, high: latest.value };
    p.priceYear = latest.year;
    p.period = periodLabel(latest.year, fiscal);
    p.source = { ...p.source, table: tableNumber(s.productId), url: tableUrl(s.productId), vector: s.vector };
    console.log(`proxy ${p.id}: ${latest.value} (${p.period}, ${s.vector})`);
  }

  data.meta.retrievedAt = new Date().toISOString();
  await writeJson('proxies.json', data);
}

let failed = false;
for (const job of [fetchCpi, refreshProxies]) {
  try {
    await job();
  } catch (err) {
    failed = true;
    console.error(err instanceof Error ? err.message : err);
  }
}
process.exit(failed ? 1 : 0);
