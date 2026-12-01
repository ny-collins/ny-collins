// Writes the project table and the background list in the repository README from
// src/data/projects.json and src/data/background.json, so the README and the website cannot drift apart.
//
//   npm run readme            rewrite the table in ../README.md
//   npm run readme -- --check fail (exit 1) if the README table is out of date
//
// The README must contain each of these pairs once; everything between a pair is generated:
//   <!-- projects:start -->   <!-- projects:end -->
//   <!-- background:start --> <!-- background:end -->
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const START = '<!-- projects:start -->';
export const END = '<!-- projects:end -->';
export const BG_START = '<!-- background:start -->';
export const BG_END = '<!-- background:end -->';

const STATUS = { live: 'Live', tool: 'Tool', archived: 'Archived' };
const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

/** Markdown table of the projects, in the order of the data file. */
export function renderTable(projects) {
  const rows = projects.map((p) => {
    const links = [p.demo ? `[live](${p.demo})` : null, `[code](${p.repo})`].filter(Boolean).join(' · ');
    return `| ${cell(p.title)} | ${cell(p.summary)} | ${STATUS[p.status] ?? cell(p.status)} | ${cell(p.stack.join(', '))} | ${links} |`;
  });
  return ['| Project | What it is | Status | Stack | Links |', '| --- | --- | --- | --- | --- |', ...rows].join('\n');
}

/** Bullet list of the background entries, in the order of the data file. */
export function renderBackground(items) {
  return items
    .map((b) => `- **${cell(b.title)}, ${cell(b.place)}, ${cell(b.period)}.** ${cell(b.summary)}`)
    .join('\n');
}

/** Returns the README text with the generated block replaced, or null if the markers are missing. */
export function replaceBlock(readme, table, START_ = START, END_ = END) {
  const a = readme.indexOf(START_);
  const b = readme.indexOf(END_);
  if (a === -1 || b === -1 || b < a || readme.indexOf(START_, a + 1) !== -1) return null;
  return `${readme.slice(0, a + START_.length)}\n${table}\n${readme.slice(b)}`;
}

function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const projects = JSON.parse(readFileSync(path.join(root, 'src/data/projects.json'), 'utf8'));
  const background = JSON.parse(readFileSync(path.join(root, 'src/data/background.json'), 'utf8'));
  const readmePath = path.resolve(root, '..', 'README.md');
  const readme = readFileSync(readmePath, 'utf8');
  const withTable = replaceBlock(readme, renderTable(projects));
  const next = withTable === null ? null : replaceBlock(withTable, renderBackground(background), BG_START, BG_END);
  if (next === null) {
    console.error(`readme: put exactly one pair of each marker in ${readmePath}:\n  ${START} ${END}\n  ${BG_START} ${BG_END}`);
    process.exit(1);
  }
  if (process.argv.includes('--check')) {
    if (next !== readme) {
      console.error('readme: the generated README blocks are out of date. Run `npm run readme`.');
      process.exit(1);
    }
    console.log('readme: generated blocks are up to date');
    return;
  }
  writeFileSync(readmePath, next);
  console.log(`readme: wrote ${projects.length} projects and ${background.length} background entries to ${readmePath}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
