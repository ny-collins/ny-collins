// Writes the project table, the background list and the notebook list in the repository README from
// src/data/projects.json, src/data/background.json and the front matter of src/content/notebook/*.md,
// so the README and the website cannot drift apart.
//
//   npm run readme            rewrite the table in ../README.md
//   npm run readme -- --check fail (exit 1) if the README table is out of date
//
// The README must contain each of these pairs once; everything between a pair is generated:
//   <!-- projects:start -->   <!-- projects:end -->
//   <!-- background:start --> <!-- background:end -->
//   <!-- notebook:start -->   <!-- notebook:end -->
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const START = '<!-- projects:start -->';
export const END = '<!-- projects:end -->';
export const BG_START = '<!-- background:start -->';
export const BG_END = '<!-- background:end -->';
export const NB_START = '<!-- notebook:start -->';
export const NB_END = '<!-- notebook:end -->';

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

/**
 * Reads the simple `key: value` lines of a Markdown file's front matter (plain, "double" or 'single' quoted
 * scalars). Lists, folded (>) and block (|) scalars are not supported and throw, so that a value is never
 * silently read wrong.
 */
export function parseFrontMatter(text, file = 'entry') {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!m) throw new Error(`${file}: no front matter block`);
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) continue;
    let v = kv[2].trim();
    if (/^[>|]/.test(v)) throw new Error(`${file}: "${kv[1]}" uses a folded or block scalar, which this script does not read`);
    const q = v[0];
    if (v.length >= 2 && (q === '"' || q === "'") && v.endsWith(q)) {
      v = v.slice(1, -1);
      v = q === '"' ? v.replace(/\\(["\\])/g, '$1') : v.replace(/''/g, "'");
    }
    data[kv[1]] = v;
  }
  return data;
}

/** Bullet list of notebook entries, newest first (ties by id). `site` has no trailing slash. */
export function renderNotebook(entries, site) {
  const tidy = (t) => String(t).replace(/\s+/g, ' ').trim();
  return [...entries]
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
    .map((e) => `- **[${tidy(e.title)}](${site}/notebook/${e.id}/)**, ${e.date}. ${tidy(e.summary)}`)
    .join('\n');
}

/** Reads every src/content/notebook/*.md under `root`; throws if title, summary or an ISO date is missing. */
export function loadNotebook(root) {
  const dir = path.join(root, 'src/content/notebook');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const fm = parseFrontMatter(readFileSync(path.join(dir, f), 'utf8'), f);
      for (const key of ['title', 'summary', 'date']) if (!fm[key]) throw new Error(`${f}: front matter has no "${key}"`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fm.date)) throw new Error(`${f}: date "${fm.date}" is not YYYY-MM-DD`);
      return { id: f.replace(/\.md$/, ''), title: fm.title, summary: fm.summary, date: fm.date };
    });
}

/** Reads `site` from astro.config.mjs, so the README links use the same address as the canonical URLs. */
export function readSite(root) {
  const m = [...readFileSync(path.join(root, 'astro.config.mjs'), 'utf8').matchAll(/^\s*site:\s*'(https?:\/\/[^']+?)\/?'/gm)];
  if (m.length !== 1) throw new Error(`astro.config.mjs: expected one site: '...' line, found ${m.length}`);
  return m[0][1];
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
  const notebook = loadNotebook(root);
  const site = readSite(root);
  let next = readme;
  for (const [body, s, e] of [
    [renderTable(projects), START, END],
    [renderBackground(background), BG_START, BG_END],
    [renderNotebook(notebook, site), NB_START, NB_END],
  ]) {
    next = next === null ? null : replaceBlock(next, body, s, e);
  }
  if (next === null) {
    console.error(`readme: put exactly one pair of each marker in ${readmePath}:\n  ${START} ${END}\n  ${BG_START} ${BG_END}\n  ${NB_START} ${NB_END}`);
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
  console.log(`readme: wrote ${projects.length} projects, ${background.length} background entries and ${notebook.length} notebook entries to ${readmePath}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
