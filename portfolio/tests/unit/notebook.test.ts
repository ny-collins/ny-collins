import { describe, expect, it } from 'vitest';
import { HOME_COUNT, byYear, entriesLabel, isoDay, longDate, newestFirst } from '../../src/lib/notebook';

const entry = (id: string, date: string) => ({ id, data: { date: new Date(date) } });

describe('newestFirst', () => {
  it('puts the newest entry first and leaves the input alone', () => {
    const input = [entry('a', '2026-02-10'), entry('b', '2026-12-01'), entry('c', '2025-06-30')];
    expect(newestFirst(input).map((e) => e.id)).toEqual(['b', 'a', 'c']);
    expect(input.map((e) => e.id)).toEqual(['a', 'b', 'c']);
  });

  it('orders entries of the same date by id, so the order never depends on file reading order', () => {
    expect(newestFirst([entry('z', '2026-03-01'), entry('m', '2026-03-01')]).map((e) => e.id)).toEqual(['m', 'z']);
  });
});

describe('byYear', () => {
  it('groups a newest-first list by year, newest year first, keeping the order inside a year', () => {
    const list = newestFirst([entry('a', '2026-02-10'), entry('b', '2026-12-01'), entry('c', '2025-06-30')]);
    expect(byYear(list).map((g) => [g.year, g.entries.map((e) => e.id)])).toEqual([
      [2026, ['b', 'a']],
      [2025, ['c']],
    ]);
  });

  it('reads the year in UTC, where the dates are written', () => {
    expect(byYear([entry('a', '2026-12-31'), entry('b', '2027-01-01')]).map((g) => g.year)).toEqual([2026, 2027]);
  });

  it('gives no groups for no entries', () => {
    expect(byYear([])).toEqual([]);
  });
});

describe('labels and dates', () => {
  it('says entry for one and entries for any other number', () => {
    expect(entriesLabel(1)).toBe('1 notebook entry');
    expect(entriesLabel(2)).toBe('2 notebook entries');
    expect(entriesLabel(0)).toBe('0 notebook entries');
  });

  it('writes dates the way the cards always have', () => {
    expect(longDate(new Date('2026-12-01'))).toBe('1 Dec 2026');
    expect(longDate(new Date('2026-02-10'))).toBe('10 Feb 2026');
    expect(isoDay(new Date('2026-12-01'))).toBe('2026-12-01');
  });

  it('shows at least one entry on the home page', () => {
    expect(HOME_COUNT).toBeGreaterThanOrEqual(1);
  });
});
