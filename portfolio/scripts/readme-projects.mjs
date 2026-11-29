// Writes the project table in the repository README from src/data/projects.json, so the README
// and the website cannot drift apart.
//
//   npm run readme            rewrite the table in ../README.md
//   npm run readme -- --check fail (exit 1) if the README table is out of date
//
// The README must contain these two lines once; everything between them is generated:
//   <!-- projects:start -->
//   <!-- projects:end -->
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const START = '<!-- projects:start -->';
export const END = '<!-- projects:end -->';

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

/** Returns the README text with the generated block replaced, or null if the markers are missing. */
export function replaceBlock(readme, table) {
  const a = readme.indexOf(START);
  const b = readme.indexOf(END);
  if (a === -1 || b === -1 || b < a || readme.indexOf(START, a + 1) !== -1) return null;
  return `${readme.slice(0, a + START.length)}\n${table}\n${readme.slice(b)}`;
}

function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const projects = JSON.parse(readFileSync(path.join(root, 'src/data/projects.json'), 'utf8'));
  const readmePath = path.resolve(root, '..', 'README.md');
  const readme = readFileSync(readmePath, 'utf8');
  const next = replaceBlock(readme, renderTable(projects));
  if (next === null) {
    console.error(`readme: put exactly one pair of markers in ${readmePath}:\n  ${START}\n  ${END}`);
    process.exit(1);
  }
  if (process.argv.includes('--check')) {
    if (next !== readme) {
      console.error('readme: the project table is out of date. Run `npm run readme`.');
      process.exit(1);
    }
    console.log('readme: project table is up to date');
    return;
  }
  writeFileSync(readmePath, next);
  console.log(`readme: wrote ${projects.length} projects to ${readmePath}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
