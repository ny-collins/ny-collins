import { describe, it, expect } from 'vitest';
import projects from '../../src/data/projects.json';

const STATUSES = ['live', 'tool', 'archived'];

describe('project data', () => {
  it('has unique ids', () => {
    const ids = projects.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every project the fields the page prints', () => {
    for (const p of projects) {
      for (const key of ['id', 'title', 'summary', 'learned', 'limits'] as const) {
        expect(p[key], `${p.id}.${key}`).toMatch(/\S/);
      }
      expect(p.stack.length, `${p.id}.stack`).toBeGreaterThan(0);
      expect(STATUSES, `${p.id}.status`).toContain(p.status);
    }
  });

  it('keeps summaries short enough for a card', () => {
    for (const p of projects) expect(p.summary.length, p.id).toBeLessThanOrEqual(170);
  });

  it('links each project to its repository under ny-collins', () => {
    for (const p of projects) expect(p.repo, p.id).toMatch(/^https:\/\/github\.com\/ny-collins\/[\w.-]+$/);
  });

  it('requires an https demo link for live projects, and none for the others', () => {
    for (const p of projects) {
      if (p.status === 'live') expect((p as { demo?: string }).demo, p.id).toMatch(/^https:\/\//);
      else expect((p as { demo?: string }).demo, p.id).toBeUndefined();
    }
  });

  it('does not show unfinished or abandoned projects as live', () => {
    const live = projects.filter((p) => p.status === 'live').map((p) => p.id);
    expect(live).not.toContain('waste2build');
    expect(live).not.toContain('kenyapool');
  });
});
