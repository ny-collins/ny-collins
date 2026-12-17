import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const publicFile = (name: string) => readFileSync(resolve(here, '../../public', name));

function pngSize(name: string) {
  const buf = publicFile(name);
  expect(buf.subarray(0, 8).toString('hex'), name).toBe('89504e470d0a1a0a');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe('icon files', () => {
  it('are square and at the sizes the head and the manifest declare', () => {
    expect(pngSize('favicon-16x16.png')).toEqual({ width: 16, height: 16 });
    expect(pngSize('favicon-32x32.png')).toEqual({ width: 32, height: 32 });
    expect(pngSize('apple-touch-icon.png')).toEqual({ width: 180, height: 180 });
    expect(pngSize('mark-192.png')).toEqual({ width: 192, height: 192 });
    expect(pngSize('mark-512.png')).toEqual({ width: 512, height: 512 });
  });

  it('include a real .ico file', () => {
    expect(publicFile('favicon.ico').subarray(0, 4).toString('hex')).toBe('00000100');
  });
});

describe('web app manifest', () => {
  const manifest = JSON.parse(publicFile('site.webmanifest').toString('utf8'));

  it('names the site and matches the page colours', () => {
    expect(manifest.name).toBe('Collins Mwangi');
    expect(manifest.theme_color).toBe('#09090b');
    expect(manifest.background_color).toBe('#09090b');
  });

  it('lists icons that exist at the declared sizes', () => {
    expect(manifest.icons.length).toBeGreaterThan(0);
    for (const icon of manifest.icons) {
      const [w, h] = icon.sizes.split('x').map(Number);
      expect(pngSize(icon.src.replace(/^\//, '')), icon.src).toEqual({ width: w, height: h });
    }
  });
});
