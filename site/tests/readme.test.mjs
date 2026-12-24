import assert from 'node:assert/strict';
import { test } from 'node:test';
import { datesFromHistory, missing, normalizeUrl, parseReadme } from '../scripts/readme.mjs';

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

test('reads small slips and reports every other bullet', () => {
  const { entries, problems } = parseReadme(`## Libraries
- [Trailing](https://a.dev/1) -
- [Em](https://a.dev/2) — Em dash.
- [Colon](https://a.dev/3): Colon.
  - [Nested](https://a.dev/4) - Indented.
+ [Plus](https://a.dev/5) - Plus.
-[Tight](https://a.dev/6) - No space.
- [Port](https://a.dev:port/7) - Broken address.
- [Bare](https://a.dev/8) No dash.
`);
  assert.deepEqual(
    entries.map((e) => [e.name, e.description]),
    [['Trailing', ''], ['Em', 'Em dash.'], ['Colon', 'Colon.'], ['Nested', 'Indented.'], ['Plus', 'Plus.']]
  );
  assert.deepEqual(problems.map((p) => p.line), [7, 8, 9]);
});

test('a broken address in a past README does not stop the build', () => {
  const { entries } = parseReadme('## Libraries\n- [New](https://a.dev/x) - x');
  const dates = datesFromHistory(entries, [
    { date: '2025-01-01', markdown: '- [Other](https://a.dev:port/x) - x' },
    { date: '2026-01-01', markdown: '- [New](https://a.dev/x) - x' },
  ]);
  assert.deepEqual(dates, { new: '2026-01-01' });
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

test('a README without libraries is refused, a horizontal rule is not an entry', () => {
  assert.equal(missing(parseReadme('## Libraries\n- [A](https://a.dev) - x\n\n* * *').entries), null);
  assert.deepEqual(parseReadme('## Libraries\n* * *\n- - -').problems, []);
  assert.match(missing(parseReadme('## Components\n- [A](https://a.dev) - x').entries), /KIND_BY_SECTION/);
  assert.match(missing([]), /No entry/);
});
