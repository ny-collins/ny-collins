import { describe, it, expect } from 'vitest';
import { background } from '../../src/data/background';

describe('background data', () => {
  it('has unique ids', () => {
    const ids = background.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every entry the fields the page prints', () => {
    for (const b of background) {
      for (const key of ['id', 'period', 'title', 'place', 'summary'] as const) {
        expect(b[key], `${b.id}.${key}`).toMatch(/\S/);
      }
    }
  });

  it('keeps each summary short enough to read at a glance', () => {
    for (const b of background) expect(b.summary.length, b.id).toBeLessThanOrEqual(500);
  });
});
