import data from '@/data/catalog.json';

export type Kind = 'library' | 'tool' | 'template' | 'app' | 'video' | 'resource';

export interface Entry {
  id: string;
  name: string;
  url: string;
  description: string;
  kind: Kind;
  /** The README's `##` and `###` headings the entry sits under. */
  section: string;
  group: string | null;
  /** The GitHub account behind it, or its site when that is not known. */
  owner: string;
  /** When the entry joined the list, ISO. */
  addedAt: string | null;
  /** An 800x420 WebP under /public, without the base path: pass it to `asset()`. */
  preview: string | null;
  repo: { name: string; url: string; stars: number; lastCommitAt: string } | null;
  npm: {
    name: string;
    /** What to install: the name, with its tag when that is not `latest`. */
    install: string;
    version: string;
    weeklyDownloads: number | null;
    /** The Mantine majors its peer range accepts, newest first. */
    mantine: number[];
  } | null;
  /** The project's npm keywords and GitHub topics, for the search. */
  keywords: string[];
}

export interface Catalog {
  generatedAt: string;
  mantine: {
    version: string;
    major: number;
    majors: number[];
    releases: { tagName: string; name: string; publishedAt: string; url: string }[];
  };
  sections: { name: string; groups: string[] }[];
  entries: Entry[];
}

export const catalog = data as unknown as Catalog;

export const REPOSITORY = 'https://github.com/xiaohanyu/awesome-mantine';

/** A file under /public, wherever the site is served from. */
export function asset(path: string) {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}${path}`;
}
