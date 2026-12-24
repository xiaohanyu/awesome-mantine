/**
 * Writes data/catalog.json and public/previews/ from the README, GitHub, npm and each project's
 * own page.
 *
 *   npm run catalog                  everything (GITHUB_TOKEN, or the `gh` CLI's login)
 *   npm run catalog -- --no-previews skip the images
 *
 * An entry whose numbers cannot be read is still shown, without them. When GitHub or npm refuses
 * more than a tenth of what is asked, retries included, the script fails: a deploy then keeps the
 * previous site instead of publishing one with its numbers gone.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import semver from 'semver';
import sharp from 'sharp';
import { FORMAT, datesFromHistory, missing as missingFrom, normalizeUrl, parseReadme } from './readme.mjs';
import { request, requireMost } from './request.mjs';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(SITE, '..');
const PREVIEWS = path.join(SITE, 'public/previews');
const PREVIEW = { width: 800, height: 420 };
const withPreviews = !process.argv.includes('--no-previews');

const warn = (message) =>
  console.warn(process.env.GITHUB_ACTIONS ? `::warning::${message}` : `warning: ${message}`);

async function pool(items, size, run) {
  const queue = [...items.entries()];
  const results = [];
  await Promise.all(
    Array.from({ length: size }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        results[next[0]] = await run(next[1]);
      }
    })
  );
  return results;
}

function git(...args) {
  return execFileSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function githubToken() {
  if (process.env.GITHUB_TOKEN) {
    return process.env.GITHUB_TOKEN;
  }
  try {
    return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim();
  } catch {
    throw new Error('Set GITHUB_TOKEN, or sign in with `gh auth login`.');
  }
}

async function githubGraphql(query) {
  const { body } = await request('https://api.github.com/graphql', {
    method: 'POST',
    timeout: 30_000,
    retries: 3,
    headers: { authorization: `bearer ${githubToken()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!body.data) {
    throw new Error(`GitHub: ${JSON.stringify(body.errors ?? body)}`);
  }
  return { ...body.data, errors: body.errors ?? [] };
}

/** Every README `main` has had, dated by when it landed there and not by when it was written. */
function readmeHistory() {
  const log = git('log', '--first-parent', '--reverse', '--format=%H %cI', '--', 'README.md').trim().split('\n');
  return log.map((line) => {
    const [sha, date] = line.split(' ');
    return { date, markdown: git('show', `${sha}:README.md`) };
  });
}

/** `owner/name` from a GitHub link or a project page on github.io. */
function repoFromUrl(url) {
  const { hostname, pathname } = new URL(url);
  const [first, second] = pathname.split('/').filter(Boolean);
  if (hostname === 'github.com' && first && second) {
    return `${first}/${second}`;
  }
  if (hostname.endsWith('.github.io') && first) {
    return `${hostname.replace('.github.io', '')}/${first}`;
  }
  return null;
}

async function readRepos(repos) {
  const data = {};
  const gone = [];
  for (let i = 0; i < repos.length; i += 25) {
    const batch = repos.slice(i, i + 25);
    const fields = batch.map((repo, n) => {
      const [owner, name] = repo.split('/').map((part) => JSON.stringify(part));
      return `r${n}: repository(owner: ${owner}, name: ${name}) {
        nameWithOwner stargazerCount pushedAt
        defaultBranchRef { target { ... on Commit { committedDate } } }
        repositoryTopics(first: 20) { nodes { topic { name } } }
        root: object(expression: "HEAD:package.json") { ... on Blob { text } }
        inner: object(expression: "HEAD:package/package.json") { ... on Blob { text } }
      }`;
    });
    const answer = await githubGraphql(`{ ${fields.join('\n')} }`);
    batch.forEach((repo, n) => {
      data[repo] = answer[`r${n}`];
      if (answer.errors.some(({ type, path: at }) => type === 'NOT_FOUND' && at?.[0] === `r${n}`)) {
        gone.push(repo);
      }
    });
  }
  if (gone.length > 0) {
    warn(`no longer on GitHub: ${gone.join(', ')}`);
  }
  requireMost('GitHub repositories', Object.values(data).filter(Boolean).length, repos.length - gone.length);
  return data;
}

function publishedName(repo) {
  for (const blob of [repo?.inner, repo?.root]) {
    try {
      const manifest = JSON.parse(blob?.text ?? 'null');
      if (manifest?.name && !manifest.private) {
        return manifest.name;
      }
    } catch {
      // Not a manifest we can read: the entry goes without npm data.
    }
  }
  return null;
}

/**
 * Weekly downloads by package, from npm's search: a page of "mantine" results holds 250 packages,
 * where the downloads API wants one call per scoped package. Both block a burst, so the calls go
 * one at a time and a refusal keeps what was already read.
 */
async function readDownloads(names) {
  const found = {};
  const missing = () => names.filter((name) => !(name in found));
  const search = async (text, from = 0) => {
    const query = new URLSearchParams({ text, size: '250', from: String(from) });
    const { body } = await request(`https://registry.npmjs.org/-/v1/search?${query}`, { retries: 3 });
    for (const { package: { name }, downloads } of body.objects) {
      found[name] ??= downloads?.weekly ?? null;
    }
    return body.total;
  };
  try {
    const total = await search('mantine');
    for (let from = 250; from < Math.min(total, 1500) && missing().length > 0; from += 250) {
      await search('mantine', from);
    }
    for (const name of missing()) {
      await search(name);
    }
  } catch (error) {
    warn(`npm downloads: ${error.message}`);
    requireMost('npm download counts', names.length - missing().length, names.length);
  }
  return found;
}

async function readPackage(name, tag, majors) {
  const { body: manifest } = await request(`https://registry.npmjs.org/${name.replace('/', '%2f')}/${tag}`, { retries: 3 });
  const range = manifest.peerDependencies?.['@mantine/core'] ?? manifest.dependencies?.['@mantine/core'];
  return {
    name,
    // What the numbers here are about: `npm install <name>` alone would take the latest tag.
    install: tag === 'latest' ? name : `${name}@${tag}`,
    version: manifest.version,
    weeklyDownloads: null,
    keywords: manifest.keywords ?? [],
    mantine:
      range && semver.validRange(range)
        ? majors.filter((major) => semver.intersects(range, `${major}.x`))
        : [],
  };
}

/** Words nearly every entry would carry: they would match everything and tell nothing. */
const COMMON = /^(mantine|react|reactjs|javascript|typescript|js|ts|npm|package|library|libraries|components?|ui|web|frontend|css|html|hacktoberfest)$/;

/** What a project says about itself, for the search: its npm keywords and GitHub topics. */
function keywordsOf(repo, pack) {
  const topics = repo?.repositoryTopics.nodes.map(({ topic }) => topic.name) ?? [];
  const all = [...(pack?.keywords ?? []), ...topics].map((word) => String(word).toLowerCase().replace(/[\s_-]+/g, ' ').trim());
  return [...new Set(all)].filter((word) => word && word.split(' ').some((part) => !COMMON.test(part)));
}

const decode = (text) => text.replace(/&amp;/g, '&').replace(/&#x2F;/gi, '/').replace(/&#38;/g, '&');

/** The image a project chose for itself: its page's social card. */
async function readPreview(entry) {
  try {
    const { body: html, url: finalUrl } = await request(entry.url, { as: 'text', retries: 1 });
    const metas = html.match(/<meta\b[^>]*>/gi) ?? [];
    const meta = ['og:image', 'og:image:url', 'twitter:image']
      .map((key) => metas.find((tag) => new RegExp(`(?:property|name)=["']?${key}["'\\s>]`, 'i').test(tag)))
      .find(Boolean);
    const source = meta?.match(/content=(?:"([^"]+)"|'([^']+)')/i);
    if (!source) {
      return null;
    }
    const image = new URL(decode(source[1] ?? source[2]), finalUrl);
    const { body } = await request(image, { as: 'buffer', timeout: 20_000, retries: 1 });
    const { width = 0, height = 0 } = await sharp(body).metadata();
    // A logo or a tall screenshot makes a poor card: those fall back to the drawn one.
    if (width < 400 || width / height < 1.2 || width / height > 3) {
      return null;
    }
    // One card for several projects (a site and its sub-site) stays with the first of them.
    const digest = createHash('sha256').update(body).digest('hex');
    return {
      digest,
      image: await sharp(body).resize({ ...PREVIEW, fit: 'cover', position: 'centre' }).webp({ quality: 78 }).toBuffer(),
    };
  } catch (error) {
    return { failed: `${entry.name} (${error.message})` };
  }
}

const { entries, problems } = parseReadme(await readFile(path.join(ROOT, 'README.md'), 'utf8'));
problems.forEach(({ line, text }) => warn(`README.md:${line} is not ${FORMAT}: ${text.trim()}`));
const reason = missingFrom(entries);
if (reason) {
  throw new Error(reason);
}

const hints = JSON.parse(await readFile(path.join(SITE, 'data/hints.json'), 'utf8'));
const hintFor = (entry) => hints[normalizeUrl(entry.url)] ?? {};
const dates = datesFromHistory(
  entries.map((entry) => ({ ...entry, was: hintFor(entry).was })),
  readmeHistory()
);

const repoOf = (entry) => hintFor(entry).repo ?? repoFromUrl(entry.url);
const repos = await readRepos([...new Set(entries.map(repoOf).filter(Boolean))]);

const { mantine } = await githubGraphql(`{
  mantine: repository(owner: "mantinedev", name: "mantine") {
    latestRelease { tagName name publishedAt url }
    releases(first: 50, orderBy: { field: CREATED_AT, direction: DESC }) {
      nodes { tagName name publishedAt url isPrerelease }
    }
  }
}`);
// The one Mantine marks as latest goes first: a fix to an older major may be more recent.
const stable = mantine.releases.nodes.filter((release) => !release.isPrerelease);
const latest = mantine.latestRelease ?? stable[0];
const releases = [latest, ...stable.filter(({ tagName }) => tagName !== latest?.tagName)].filter(Boolean).slice(0, 5);
const { body: core } = await request('https://registry.npmjs.org/@mantine%2fcore/latest', { retries: 3 });
const current = semver.major(core.version);
const majors = Array.from({ length: 4 }, (_, n) => current - n);

const packages = {};
let asked = 0;
await pool(entries.filter((entry) => entry.kind === 'library'), 8, async (entry) => {
  const hint = hintFor(entry);
  const name = hint.npm ?? publishedName(repos[repoOf(entry)]);
  if (!name) {
    warn(`${entry.name}: no npm package found, add it to site/data/hints.json`);
    return;
  }
  asked += 1;
  try {
    packages[entry.id] = await readPackage(name, hint.tag ?? 'latest', majors);
  } catch (error) {
    warn(`${entry.name}: ${error.message}`);
    if (error.status === 404) {
      asked -= 1;
    }
  }
});
requireMost('npm packages', Object.keys(packages).length, asked);
const downloads = await readDownloads([...new Set(Object.values(packages).map(({ name }) => name))]);
for (const pack of Object.values(packages)) {
  pack.weeklyDownloads = downloads[pack.name] ?? null;
}
const uncounted = Object.values(packages).filter(({ weeklyDownloads }) => weeklyDownloads === null);
if (uncounted.length > 0) {
  warn(`no download count for ${uncounted.map(({ name }) => name).join(', ')}`);
}

let previews = [];
if (withPreviews) {
  await rm(PREVIEWS, { recursive: true, force: true });
  await mkdir(PREVIEWS, { recursive: true });
  // A github.com page's card only repeats the repository's name and numbers.
  const cards = await pool(entries, 10, (entry) =>
    new URL(entry.url).hostname === 'github.com' ? null : readPreview(entry)
  );
  const failed = cards.filter((card) => card?.failed).map((card) => card.failed);
  if (failed.length > 0) {
    warn(`no answer for the preview of ${failed.join(', ')}`);
  }
  // Some sites turn every script away, so only a general failure stops the build.
  requireMost('project pages', cards.length - failed.length, cards.length, 0.7);
  const used = new Set();
  for (const [n, card] of cards.entries()) {
    previews[n] = null;
    if (card?.image && !used.has(card.digest)) {
      used.add(card.digest);
      await writeFile(path.join(PREVIEWS, `${entries[n].id}.webp`), card.image);
      previews[n] = `/previews/${entries[n].id}.webp`;
    }
  }
} else {
  const files = new Set(await readdir(PREVIEWS).catch(() => []));
  previews = entries.map(({ id }) => (files.has(`${id}.webp`) ? `/previews/${id}.webp` : null));
}

const catalog = {
  generatedAt: new Date().toISOString(),
  mantine: { version: core.version, major: current, majors, releases },
  sections: [...new Set(entries.map(({ section }) => section))].map((name) => ({
    name,
    groups: [...new Set(entries.filter((e) => e.section === name && e.group).map((e) => e.group))],
  })),
  entries: entries.map((entry, n) => {
    const repo = repos[repoOf(entry)];
    const pack = packages[entry.id];
    return {
      ...entry,
      // Whose it is, so that the spotlight never shows one author twice.
      owner: (hintFor(entry).owner ?? repoOf(entry)?.split('/')[0] ?? new URL(entry.url).hostname).toLowerCase(),
      addedAt: dates[entry.id],
      preview: previews[n],
      repo: repo
        ? {
            name: repo.nameWithOwner,
            url: `https://github.com/${repo.nameWithOwner}`,
            stars: repo.stargazerCount,
            lastCommitAt: repo.defaultBranchRef?.target?.committedDate ?? repo.pushedAt,
          }
        : null,
      npm: pack ? { name: pack.name, install: pack.install, version: pack.version, weeklyDownloads: pack.weeklyDownloads, mantine: pack.mantine } : null,
      keywords: keywordsOf(repo, pack),
    };
  }),
};
await writeFile(path.join(SITE, 'data/catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`);

const count = (test) => catalog.entries.filter(test).length;
console.log(
  `${entries.length} entries, ${count((e) => e.repo)} with a repository, ${count((e) => e.npm)} with a package, ` +
    `${count((e) => e.preview)} with a preview, Mantine ${core.version}`
);
