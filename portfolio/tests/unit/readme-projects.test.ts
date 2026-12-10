import { describe, it, expect } from 'vitest';
import { renderTable, renderBackground, replaceBlock, parseFrontMatter, renderNotebook, START, END, BG_START, BG_END, NB_START, NB_END } from '../../scripts/readme-projects.mjs';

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

describe('renderBackground', () => {
  const items = [
    { title: 'Intern', place: 'Swiftel Fibre', period: 'Feb \u2013 Aug 2025', summary: 'Did  things.' },
    { title: 'Course', place: 'IYF', period: 'Graduated June 2025', summary: 'Web development.' },
  ];

  it('renders one bullet per entry, collapsing whitespace', () => {
    expect(renderBackground(items).split('\n')).toEqual([
      '- **Intern, Swiftel Fibre, Feb \u2013 Aug 2025.** Did things.',
      '- **Course, IYF, Graduated June 2025.** Web development.',
    ]);
  });

  it('replaces its own block without touching the projects block', () => {
    const readme = `${START}\nT\n${END}\n${BG_START}\nold\n${BG_END}\n`;
    expect(replaceBlock(readme, 'NEW', BG_START, BG_END)).toBe(`${START}\nT\n${END}\n${BG_START}\nNEW\n${BG_END}\n`);
  });
});

describe('parseFrontMatter', () => {
  const md = [
    '---',
    'title: Plain title',
    'summary: "Quoted: with a colon and \\"escaped\\" quotes."',
    "intro: 'It''s single quoted'",
    'tags: [A, B]',
    'date: 2026-12-01',
    '---',
    '',
    'title: not front matter',
  ].join('\n');

  it('reads plain, double-quoted and single-quoted values and ignores the body', () => {
    const fm = parseFrontMatter(md);
    expect(fm.title).toBe('Plain title');
    expect(fm.summary).toBe('Quoted: with a colon and "escaped" quotes.');
    expect(fm.intro).toBe("It's single quoted");
    expect(fm.date).toBe('2026-12-01');
  });

  it('throws without front matter, and on folded or block scalars', () => {
    expect(() => parseFrontMatter('# no front matter', 'x.md')).toThrow(/x\.md: no front matter/);
    expect(() => parseFrontMatter('---\nsummary: >\n  folded\n---\n', 'y.md')).toThrow(/y\.md: "summary" uses a folded/);
  });
});

describe('renderNotebook', () => {
  const entries = [
    { id: 'old', title: 'Old', summary: 'First  one.', date: '2026-02-10' },
    { id: 'new', title: 'New', summary: 'Second one.', date: '2026-12-01' },
  ];

  it('lists newest first with a link to each entry page', () => {
    expect(renderNotebook(entries, 'https://x.example').split('\n')).toEqual([
      '- **[New](https://x.example/notebook/new/)**, 2026-12-01. Second one.',
      '- **[Old](https://x.example/notebook/old/)**, 2026-02-10. First one.',
    ]);
  });

  it('does not reorder the array it is given', () => {
    renderNotebook(entries, 'https://x.example');
    expect(entries[0].id).toBe('old');
  });

  it('replaces its own block with the notebook markers', () => {
    const readme = `${NB_START}\nold\n${NB_END}\n`;
    expect(replaceBlock(readme, 'NEW', NB_START, NB_END)).toBe(`${NB_START}\nNEW\n${NB_END}\n`);
  });
});
