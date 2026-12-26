import type { Entry, Kind } from './catalog';

export type Sort = 'featured' | 'newest' | 'stars' | 'downloads' | 'updated' | 'name';

export interface Filters {
  query: string;
  kind: Kind | null;
  group: string | null;
  /** A Mantine major: only what declares support for it. */
  mantine: number | null;
  sort: Sort;
}

export const NO_FILTERS: Filters = { query: '', kind: null, group: null, mantine: null, sort: 'featured' };

const SORTS: Sort[] = ['featured', 'newest', 'stars', 'downloads', 'updated', 'name'];
const KINDS: Kind[] = ['library', 'tool', 'template', 'app', 'video', 'resource'];

const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

/** How well an entry answers a query; 0 when a word of it is nowhere. */
export function score(entry: Entry, query: string): number {
  const name = entry.name.toLowerCase();
  const rest = [entry.description, entry.section, entry.group, entry.npm?.name, entry.repo?.name, ...entry.keywords]
    .join(' ')
    .toLowerCase();
  let total = 0;
  for (const word of words(query)) {
    if (name.split(/[\s-]+/).some((part) => part.startsWith(word))) {
      total += 4;
    } else if (name.replace(/[\s-]+/g, '').includes(word.replace(/-/g, ''))) {
      total += 3;
    } else if (rest.includes(word)) {
      total += 1;
    } else {
      return 0;
    }
  }
  return total;
}

const time = (date?: string | null) => (date ? Date.parse(date) : 0);

const COMPARE: Record<Exclude<Sort, 'featured'>, (a: Entry, b: Entry) => number> = {
  newest: (a, b) => time(b.addedAt) - time(a.addedAt),
  stars: (a, b) => (b.repo?.stars ?? -1) - (a.repo?.stars ?? -1),
  downloads: (a, b) => (b.npm?.weeklyDownloads ?? -1) - (a.npm?.weeklyDownloads ?? -1),
  updated: (a, b) => time(b.repo?.lastCommitAt) - time(a.repo?.lastCommitAt),
  name: (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }),
};

/** The entries that pass the filters. `featured` is the README's own order; a query ranks first. */
export function browse(entries: Entry[], filters: Filters): Entry[] {
  const { query, kind, group, mantine, sort } = filters;
  const searching = words(query).length > 0;
  const scored = entries
    .filter(
      (entry) =>
        (!kind || entry.kind === kind) &&
        (!group || entry.group === group) &&
        (!mantine || entry.npm?.mantine.includes(mantine))
    )
    .map((entry) => ({ entry, rank: searching ? score(entry, query) : 0 }))
    .filter(({ rank }) => !searching || rank > 0);

  if (sort !== 'featured') {
    scored.sort((a, b) => COMPARE[sort](a.entry, b.entry));
  } else if (searching) {
    scored.sort((a, b) => b.rank - a.rank);
  }
  return scored.map(({ entry }) => entry);
}

/** Filters as a query string, so a search can be shared; defaults are left out. */
export function toSearch(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.query.trim()) {
    params.set('q', filters.query.trim());
  }
  for (const key of ['kind', 'group', 'mantine'] as const) {
    if (filters[key]) {
      params.set(key, String(filters[key]));
    }
  }
  if (filters.sort !== 'featured') {
    params.set('sort', filters.sort);
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

export function fromSearch(search: string): Filters {
  const params = new URLSearchParams(search);
  const pick = <T extends string>(key: string, allowed: T[]) =>
    allowed.find((value) => value === params.get(key)) ?? null;
  return {
    query: params.get('q') ?? '',
    kind: pick('kind', KINDS),
    group: params.get('group'),
    mantine: Number(params.get('mantine')) || null,
    sort: pick('sort', SORTS) ?? 'featured',
  };
}

/**
 * The entries in the spotlight: a different handful each day, picked by the date alone. The draw is
 * among owners, then among what each one has, so a longer list of projects gives no better odds.
 * Only entries with a preview and, where the repository is known, a commit in the last year.
 */
export function spotlight(entries: Entry[], date: string, count = 7): Entry[] {
  const day = Math.floor(Date.parse(date) / 86_400_000);
  const year = Date.parse(date) - 365 * 86_400_000;
  const hash = (text: string) => {
    let value = 2166136261 ^ day;
    for (const char of text) {
      value = Math.imul(value ^ char.codePointAt(0)!, 16777619);
    }
    value = Math.imul(value ^ (value >>> 15), 2246822507);
    return (value ^ (value >>> 13)) >>> 0;
  };
  const owners = new Map<string, Entry>();
  entries
    .filter((e) => e.preview && e.kind !== 'video' && e.section !== 'Official Links')
    .filter((e) => !e.repo || Date.parse(e.repo.lastCommitAt) > year)
    .sort((a, b) => hash(a.id) - hash(b.id))
    .forEach((entry) => owners.has(entry.owner) || owners.set(entry.owner, entry));
  return [...owners]
    .sort(([a], [b]) => hash(`@${a}`) - hash(`@${b}`))
    .slice(0, count)
    .map(([, entry]) => entry);
}
