import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));

describe('profile README', () => {
  it('does not link to the X account', () => {
    const readme = readFileSync(resolve(here, '../../../README.md'), 'utf8');
    expect(readme).not.toContain('CollinsMwa206');
    expect(readme).not.toContain('https://x.com/');
  });
});
