import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { datesFromHistory, normalizeUrl, parseReadme } from '../scripts/readme.mjs';

const README = `# Awesome

## Contents

- [Libraries](#libraries)

## Libraries

### Data and Tables

- [Table](https://a.dev/table/) - A table, with \`code\` and a [demo](https://b.dev).
-  [Old Style](https://a.dev/old) – Two spaces and an en dash
- **[Bold](https://a.dev/bold)** - Bold link.
- [Table](https://a.dev/other) - Same name again.
- broken entry

## Something New

- [Bare](https://c.dev)
`;

test('reads entries, sections and groups', () => {
  const { entries, problems } = parseReadme(README);
  assert.deepEqual(
    entries.map((e) => [e.id, e.kind, e.group, e.description]),
    [
      ['table', 'library', 'Data and Tables', 'A table, with code and a demo.'],
      ['old-style', 'library', 'Data and Tables', 'Two spaces and an en dash'],
      ['bold', 'library', 'Data and Tables', 'Bold link.'],
      ['table-2', 'library', 'Data and Tables', 'Same name again.'],
      ['bare', 'resource', null, ''],
    ]
  );
  assert.deepEqual(problems, [{ line: 15, text: '- broken entry' }]);
});

test('every bullet of the real README is an entry', async () => {
  const markdown = await readFile(new URL('../../README.md', import.meta.url), 'utf8');
  const { entries, problems } = parseReadme(markdown);
  assert.deepEqual(problems, []);
  assert.equal(entries.length, markdown.split('\n').filter((l) => /^[-*]\s+\**\[[^\]]+\]\(http/.test(l)).length);
});

test('a moved link or a new wording keeps the first date', () => {
  const { entries } = parseReadme('## Libraries\n- [Homarr](https://github.com/new/homarr) - x\n- [Fresh](https://f.dev) - y');
  const dates = datesFromHistory(entries, [
    { date: '2024-01-01', markdown: '- [homarr](https://github.com/old/homarr) - x' },
    { date: '2026-01-01', markdown: '[Homarr](https://github.com/new/homarr) [Fresh](https://f.dev/)' },
  ]);
  assert.deepEqual(dates, { homarr: '2024-01-01', fresh: '2026-01-01' });
});

test('URLs compare without scheme, www, query or final slash', () => {
  assert.equal(normalizeUrl('http://www.Site.dev/a/?ref=x#top'), 'site.dev/a');
  assert.equal(normalizeUrl('https://www.youtube.com/watch?v=Ab1&t=9'), 'youtube.com/watch?v=Ab1');
  assert.notEqual(normalizeUrl('https://youtube.com/watch?v=Ab1'), normalizeUrl('https://youtube.com/watch?v=aB1'));
});
