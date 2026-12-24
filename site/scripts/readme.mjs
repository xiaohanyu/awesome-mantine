/**
 * Reads the list out of the README. The README is the only place where an entry lives: the site
 * never adds, hides or rewrites one.
 *
 * An entry is `- [Name](https://url) - Description.` under a `##` section, optionally under a
 * `###` group. Small slips (another dash, a colon, an indent) are read all the same; any other
 * bullet that does not parse is reported, never dropped in silence.
 */

export const FORMAT = '"- [Name](https://url) - Description."';

/** Sections that hold the site's own furniture instead of entries. */
const NOT_A_LIST = new Set(['Contents']);

/** What each section holds. A section that is not here is shown as plain resources. */
const KIND_BY_SECTION = {
  Libraries: 'library',
  'Themes and Tools': 'tool',
  Boilerplates: 'template',
  Showcase: 'app',
  'Companies and Products Using Mantine': 'app',
  Videos: 'video',
};

/** Why the page cannot be built from these entries, if so. */
export function missing(entries) {
  if (entries.length === 0) {
    return 'No entry found in README.md';
  }
  if (!entries.some(({ kind }) => kind === 'library')) {
    return 'No entry under "## Libraries" in README.md: if the section has a new name, update KIND_BY_SECTION in site/scripts/readme.mjs';
  }
  return null;
}

export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * An address as an identity: no scheme, `www`, fragment, tracking or final slash. YouTube's `v` and
 * `list` stay, being the only part that tells two videos apart.
 */
export function normalizeUrl(url) {
  const { hostname, pathname, searchParams } = new URL(url);
  const page = `${hostname.replace(/^www\./, '')}${pathname.replace(/\/+$/, '')}`.toLowerCase();
  const own = ['v', 'list'].filter((key) => searchParams.has(key)).map((key) => `${key}=${searchParams.get(key)}`);
  return own.length > 0 ? `${page}?${own.join('&')}` : page;
}

/** `**bold**`, `code` and `[text](url)` as plain text: a card shows no Markdown. */
export function plainText(markdown) {
  return markdown
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_]{2}([^*_]+)[*_]{2}/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

export function parseReadme(markdown) {
  const entries = [];
  const problems = [];
  const ids = new Set();
  let section = null;
  let group = null;

  markdown.split('\n').forEach((line, index) => {
    const heading = line.match(/^(#{2,3})\s+(.+?)\s*$/);
    if (heading) {
      if (heading[1] === '##') {
        section = heading[2];
        group = null;
      } else {
        group = heading[2];
      }
      return;
    }
    if (!section || NOT_A_LIST.has(section) || !/^\s*[-*+][\s[]/.test(line) || /^\s*([-*]\s*){3,}$/.test(line)) {
      return;
    }

    const match = line.match(/^\s*[-*+]\s+(?:\*\*)?\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)(?:\*\*)?(?:\s*[-–—:](?:\s+(.*))?)?\s*$/);
    if (!match || !URL.canParse(match[2])) {
      problems.push({ line: index + 1, text: line });
      return;
    }

    const [, name, url, description = ''] = match;
    const base = slugify(name);
    let id = base;
    for (let n = 2; ids.has(id); n += 1) {
      id = `${base}-${n}`;
    }
    ids.add(id);
    entries.push({
      id,
      name,
      url,
      description: plainText(description),
      kind: KIND_BY_SECTION[section] ?? 'resource',
      section,
      group,
    });
  });

  return { entries, problems };
}

/**
 * When each entry joined the list, from the README's history, oldest version first. An entry is
 * recognised by its URL or by its name, so moving a link or rewording a line does not make an old
 * entry look new; when both changed, `was` is the URL it had.
 */
export function datesFromHistory(entries, versions) {
  const dates = {};
  const seen = versions.map(({ date, markdown }) => {
    const urls = new Set();
    const names = new Set();
    for (const [, name, url] of markdown.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)) {
      // A past version may hold a broken address, corrected since.
      if (URL.canParse(url)) {
        urls.add(normalizeUrl(url));
      }
      names.add(slugify(name.split('/').pop()));
    }
    return { date, urls, names };
  });
  for (const entry of entries) {
    const first = seen.find(
      ({ urls, names }) =>
        urls.has(normalizeUrl(entry.url)) ||
        names.has(slugify(entry.name)) ||
        (entry.was && urls.has(normalizeUrl(entry.was)))
    );
    dates[entry.id] = first?.date ?? null;
  }
  return dates;
}
