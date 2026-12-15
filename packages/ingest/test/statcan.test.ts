import { describe, expect, it } from 'vitest';
import { indexSeries, parseWdsResponse, periodLabel, seriesKey, tableNumber, tableUrl } from '../src/statcan.ts';

describe('Statistics Canada helpers', () => {
  it('formats table numbers and URLs the way Statistics Canada prints them', () => {
    expect(tableNumber(18100005)).toBe('18-10-0005-01');
    expect(tableNumber(35100013)).toBe('35-10-0013-01');
    expect(tableUrl(14100064)).toBe('https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1410006401');
  });

  it('labels fiscal years', () => {
    expect(periodLabel(2023, true)).toBe('2023/2024 fiscal year');
    expect(periodLabel(2025, false)).toBe('2025');
  });
});

describe('parseWdsResponse', () => {
  const ok = {
    status: 'SUCCESS',
    object: {
      productId: 18100005,
      coordinate: '2.2.0.0.0.0.0.0.0.0',
      vectorId: 41693271,
      vectorDataPoint: [
        { refPer: '2024-01-01', value: 160.9, scalarFactorCode: 0 },
        { refPer: '2025-01-01', value: 164.2, scalarFactorCode: 0 },
        { refPer: '2026-01-01', value: null, scalarFactorCode: 0 },
      ],
    },
  };

  it('reads years and values, skipping missing values', () => {
    const [s] = parseWdsResponse([ok]);
    expect(s?.vector).toBe('v41693271');
    expect(s?.points).toEqual([
      { year: 2024, value: 160.9 },
      { year: 2025, value: 164.2 },
    ]);
  });

  it('applies the scalar factor', () => {
    const scaled = { ...ok, object: { ...ok.object, vectorDataPoint: [{ refPer: '2023-01-01', value: 1.5, scalarFactorCode: 3 }] } };
    expect(parseWdsResponse([scaled])[0]?.points[0]?.value).toBe(1500);
  });

  it('looks series up by table and coordinate, since WDS reorders them', () => {
    const wages = {
      status: 'SUCCESS',
      object: { productId: 14100064, coordinate: '1.4.1.1.1.1.0.0.0.0', vectorId: 2196617, vectorDataPoint: [{ refPer: '2025-01-01', value: 30.77 }] },
    };
    const index = indexSeries(parseWdsResponse([wages, ok]));
    expect(index.get(seriesKey(18100005, '2.2.0.0.0.0.0.0.0.0'))?.vector).toBe('v41693271');
    expect(index.get(seriesKey(14100064, '1.4.1.1.1.1.0.0.0.0'))?.points[0]?.value).toBe(30.77);
  });

  it('throws when any series failed, so nothing gets written', () => {
    expect(() => parseWdsResponse([ok, { status: 'FAILED' }])).toThrow(/request 1 failed/);
    expect(() => parseWdsResponse({})).toThrow();
  });
});
