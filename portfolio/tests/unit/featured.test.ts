import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { featured, projects, rest } from '../../src/data/projects';

const here = dirname(fileURLToPath(import.meta.url));

describe('featured projects', () => {
  it('are the four chosen for the home page, in file order', () => {
    expect(featured.map((p) => p.id)).toEqual(['tabiri', 'coweekjv', 'geodrome', 'techbros']);
  });

  it('are all live', () => {
    for (const p of featured) expect(p.status, p.id).toBe('live');
  });

  it('together with the rest make up every project exactly once', () => {
    expect(featured.length + rest.length).toBe(projects.length);
    expect(new Set([...featured, ...rest].map((p) => p.id)).size).toBe(projects.length);
  });

  it('leave at least one project for the faded preview', () => {
    expect(rest.length).toBeGreaterThan(0);
  });
});

describe('hero mark', () => {
  function pngSize(file: string) {
    const buf = readFileSync(resolve(here, '../../public', file));
    expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }

  it('ships square images at the two sizes the srcset names', () => {
    expect(pngSize('mark-192.png')).toEqual({ width: 192, height: 192 });
    expect(pngSize('mark-512.png')).toEqual({ width: 512, height: 512 });
  });
});
