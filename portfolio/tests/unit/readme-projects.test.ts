import { describe, it, expect } from 'vitest';
import { renderTable, replaceBlock, START, END } from '../../scripts/readme-projects.mjs';

const sample = [
  { title: 'A|B', summary: 'Does  a thing.', status: 'live', stack: ['X', 'Y'], demo: 'https://a.example', repo: 'https://github.com/ny-collins/a' },
  { title: 'C', summary: 'Old.', status: 'archived', stack: ['Z'], repo: 'https://github.com/ny-collins/c' },
];

describe('renderTable', () => {
  const lines = renderTable(sample).split('\n');

  it('has a header, a separator and one row per project', () => {
    expect(lines).toHaveLength(2 + sample.length);
    expect(lines[0]).toBe('| Project | What it is | Status | Stack | Links |');
  });

  it('escapes pipes and collapses whitespace inside cells', () => {
    expect(lines[2]).toBe('| A\\|B | Does a thing. | Live | X, Y | [live](https://a.example) · [code](https://github.com/ny-collins/a) |');
  });

  it('omits the live link when there is no demo', () => {
    expect(lines[3]).toBe('| C | Old. | Archived | Z | [code](https://github.com/ny-collins/c) |');
  });
});

describe('replaceBlock', () => {
  const readme = `intro\n${START}\nold table\n${END}\noutro\n`;

  it('replaces only what is between the markers', () => {
    expect(replaceBlock(readme, 'NEW')).toBe(`intro\n${START}\nNEW\n${END}\noutro\n`);
  });

  it('is stable when run twice', () => {
    const once = replaceBlock(readme, 'NEW') as string;
    expect(replaceBlock(once, 'NEW')).toBe(once);
  });

  it('returns null when markers are missing, reversed or repeated', () => {
    expect(replaceBlock('no markers', 'NEW')).toBeNull();
    expect(replaceBlock(`${END}\n${START}`, 'NEW')).toBeNull();
    expect(replaceBlock(`${START}${END}${START}${END}`, 'NEW')).toBeNull();
  });
});
