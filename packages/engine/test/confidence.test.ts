import { describe, expect, it } from 'vitest';
import { confidenceOf, isAmbiguous, rangeFor } from '../src/confidence';

describe('rangeFor', () => {
  it('spreads counts by a share and keeps whole counts whole', () => {
    expect(rangeFor(26, 'fairly', 'count')).toEqual({ low: 21, central: 26, high: 31 });
    expect(rangeFor(900, 'rough', 'count')).toEqual({ low: 450, central: 900, high: 1350 });
    expect(rangeFor(10, 'sure', 'count')).toEqual({ low: 10, central: 10, high: 10 });
  });

  it('spreads money without rounding to whole dollars', () => {
    expect(rangeFor(30.77, 'fairly', 'money')).toEqual({ low: 24.616, central: 30.77, high: 36.924 });
  });

  it('spreads fractions by points and stays within 0 to 100%', () => {
    expect(rangeFor(0.3, 'fairly', 'fraction')).toEqual({ low: 0.2, central: 0.3, high: 0.4 });
    expect(rangeFor(0.05, 'rough', 'fraction')).toEqual({ low: 0, central: 0.05, high: 0.3 });
    expect(rangeFor(0.9, 'rough', 'fraction')).toEqual({ low: 0.65, central: 0.9, high: 1 });
  });

  it('keeps years whole and at least 1', () => {
    expect(rangeFor(2, 'fairly', 'years')).toEqual({ low: 1, central: 2, high: 3 });
    expect(rangeFor(4, 'rough', 'years')).toEqual({ low: 2, central: 4, high: 8 });
    expect(rangeFor(0, 'sure', 'years')).toEqual({ low: 1, central: 1, high: 1 });
  });
});

describe('confidenceOf', () => {
  it('reads back the answer that produced a range', () => {
    for (const [central, kind] of [
      [26, 'count'],
      [12000, 'money'],
      [0.3, 'fraction'],
      [3, 'years'],
    ] as const) {
      for (const level of ['sure', 'fairly', 'rough'] as const) {
        expect(confidenceOf(rangeFor(central, level, kind), kind)).toBe(level);
      }
    }
  });

  it('calls any other range custom', () => {
    expect(confidenceOf({ low: 160, central: 319, high: 319 }, 'money')).toBe('custom');
    expect(confidenceOf({ low: 0.2, central: 0.3, high: 0.5 }, 'fraction')).toBe('custom');
  });

  it('prefers fairly sure when the range cannot tell the answers apart', () => {
    expect(isAmbiguous(0, 'count')).toBe(true);
    expect(confidenceOf({ low: 0, central: 0, high: 0 }, 'count')).toBe('fairly');
    expect(isAmbiguous(0, 'fraction')).toBe(false);
  });
});
