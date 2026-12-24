import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NO_FILTERS, browse, fromSearch, spotlight, toSearch } from '../lib/browse.ts';

const entry = (name, more = {}) => ({
  id: name.toLowerCase().replace(/\W+/g, '-'),
  name,
  url: `https://${name.toLowerCase().replace(/\W+/g, '')}.dev`,
  description: '',
  kind: 'library',
  section: 'Libraries',
  group: null,
  owner: name.toLowerCase(),
  addedAt: '2026-01-01',
  preview: '/previews/x.webp',
  repo: null,
  npm: null,
  keywords: [],
  ...more,
});
const names = (entries) => entries.map(({ name }) => name);
const LIST = [
  entry('Mantine Gantt', { description: 'Chart with a table view.', npm: { name: 'mantine-gantt', mantine: [9] } }),
  entry('Mantine DataTable', { npm: { name: 'mantine-datatable', mantine: [9, 8], weeklyDownloads: 50 } }),
  entry('React Table', { group: 'Data', addedAt: '2026-05-01', repo: { name: 'a/b', stars: 9, lastCommitAt: '2026-06-01' } }),
  entry('Vite template', { kind: 'template' }),
];

test('no filter keeps the README order', () => {
  assert.deepEqual(names(browse(LIST, NO_FILTERS)), names(LIST));
});

test('a name match comes before a description match, and every word must match', () => {
  assert.deepEqual(names(browse(LIST, { ...NO_FILTERS, query: ' TABLE ' })), ['React Table', 'Mantine DataTable', 'Mantine Gantt']);
  assert.deepEqual(names(browse(LIST, { ...NO_FILTERS, query: 'data-table' })), ['Mantine DataTable']);
  assert.deepEqual(browse(LIST, { ...NO_FILTERS, query: 'table zebra' }), []);
  const tagged = [...LIST, entry('Planner', { keywords: ['calendar'] })];
  assert.deepEqual(names(browse(tagged, { ...NO_FILTERS, query: 'calendar' })), ['Planner']);
});

test('filters combine', () => {
  assert.deepEqual(names(browse(LIST, { ...NO_FILTERS, mantine: 8 })), ['Mantine DataTable']);
  assert.deepEqual(names(browse(LIST, { ...NO_FILTERS, kind: 'template' })), ['Vite template']);
  assert.deepEqual(browse(LIST, { ...NO_FILTERS, kind: 'template', mantine: 9 }), []);
});

test('an unknown number sorts last', () => {
  assert.equal(browse(LIST, { ...NO_FILTERS, sort: 'stars' })[0].name, 'React Table');
  assert.equal(browse(LIST, { ...NO_FILTERS, sort: 'downloads' })[0].name, 'Mantine DataTable');
  assert.equal(browse(LIST, { ...NO_FILTERS, sort: 'newest' })[0].name, 'React Table');
});

test('filters survive the URL, and a made-up URL is harmless', () => {
  const filters = { query: 'data table', kind: 'library', group: 'Data and Tables', mantine: 9, sort: 'stars' };
  assert.deepEqual(fromSearch(toSearch(filters)), filters);
  assert.equal(toSearch(NO_FILTERS), '');
  assert.deepEqual(fromSearch('?kind=nope&sort=toString&mantine=abc'), NO_FILTERS);
});

test('the spotlight changes by the day, not by the hour, one entry per owner', () => {
  const many = Array.from({ length: 30 }, (_, n) =>
    entry(`P${n}`, { owner: `owner${n % 10}`, repo: { name: `owner${n % 10}/p${n}`, stars: 1, lastCommitAt: '2026-12-01' } })
  );
  const pick = (date) => names(spotlight(many, date));
  assert.deepEqual(pick('2026-12-24T01:00:00Z'), pick('2026-12-24T23:00:00Z'));
  assert.notDeepEqual(pick('2026-12-24T01:00:00Z'), pick('2026-12-25T01:00:00Z'));
  const owners = spotlight(many, '2026-12-24').map((e) => e.owner);
  assert.equal(new Set(owners).size, 7);
  assert.deepEqual(spotlight([entry('Old', { repo: { name: 'a/b', stars: 1, lastCommitAt: '2020-01-01' } })], '2026-12-24'), []);
});

test('many projects give an owner no better odds in the spotlight', () => {
  const many = Array.from({ length: 40 }, (_, n) => entry(`Many${n}`, { owner: 'many', preview: '/x.webp' }));
  const single = Array.from({ length: 19 }, (_, n) => entry(`One${n}`, { owner: `one${n}`, preview: '/x.webp' }));
  let days = 0;
  for (let day = 0; day < 1000; day += 1) {
    days += spotlight([...many, ...single], new Date(day * 86_400_000).toISOString(), 5).some((e) => e.owner === 'many');
  }
  // 5 places for 20 owners: one day in four.
  assert.ok(days > 200 && days < 300, `${days} days in 1000`);
});
