// Prints a Markdown coverage table from every coverage/**/coverage-summary.json.
// CI appends it to the job summary. Thresholds are enforced by Vitest, not here.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = 'coverage';

function findSummaries(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return findSummaries(path);
    return name === 'coverage-summary.json' ? [path] : [];
  });
}

const rows = findSummaries(root)
  .sort()
  .map((file) => {
    const { total } = JSON.parse(readFileSync(file, 'utf8'));
    const project = relative(root, join(file, '..'));
    const pct = (metric) => `${total[metric].pct}%`;
    return `| \`${project}\` | ${pct('lines')} | ${pct('branches')} | ${pct('functions')} | ${pct('statements')} |`;
  });

console.log('## Coverage\n');
if (rows.length === 0) {
  console.log('No affected project produced a coverage report.');
} else {
  console.log('| Project | Lines | Branches | Functions | Statements |');
  console.log('| ------- | ----- | -------- | --------- | ---------- |');
  console.log(rows.join('\n'));
}
