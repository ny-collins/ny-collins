// Helpers for the notebook list. They take plain objects, so vitest can test them without Astro.
// Collection entries from getCollection('notebook') have this shape: { id, data: { date, ... } }.

/** How many entries the home page shows before it points to /notebook/. */
export const HOME_COUNT = 3;

interface Dated {
  id: string;
  data: { date: Date };
}

/** Newest first; entries with the same date keep a fixed order (by id). Does not change the input. */
export function newestFirst<T extends Dated>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}

/** Groups a newest-first list by calendar year (UTC, the zone the dates are written in), newest year first. */
export function byYear<T extends Dated>(entries: readonly T[]): { year: number; entries: T[] }[] {
  const groups: { year: number; entries: T[] }[] = [];
  for (const entry of entries) {
    const year = entry.data.date.getUTCFullYear();
    const last = groups[groups.length - 1];
    if (last && last.year === year) last.entries.push(entry);
    else groups.push({ year, entries: [entry] });
  }
  return groups;
}

/** "3 notebook entries", "1 notebook entry". */
export const entriesLabel = (n: number) => `${n} notebook ${n === 1 ? 'entry' : 'entries'}`;

/** "1 Dec 2026". */
export const longDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "2026-12-01", for the <time datetime> attribute. */
export const isoDay = (d: Date) => d.toISOString().slice(0, 10);
