/** Fails when a bullet of the README is not an entry the site can read. Runs on pull requests. */
import { readFile } from 'node:fs/promises';
import { FORMAT, missing, parseReadme } from './readme.mjs';

const { entries, problems } = parseReadme(await readFile(new URL('../../README.md', import.meta.url), 'utf8'));
for (const { line, text } of problems) {
  const message = `not ${FORMAT}: ${text.trim()}`;
  console.error(process.env.GITHUB_ACTIONS ? `::error file=README.md,line=${line}::${message}` : `README.md:${line} ${message}`);
}
const reason = missing(entries);
if (reason) {
  console.error(process.env.GITHUB_ACTIONS ? `::error file=README.md::${reason}` : reason);
}
console.log(`${entries.length} entries, ${problems.length} problems`);
process.exitCode = problems.length > 0 || reason ? 1 : 0;
