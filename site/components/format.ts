import type { Kind } from '@/lib/catalog';

export const KIND_LABEL: Record<Kind, string> = {
  library: 'Libraries',
  template: 'Templates',
  app: 'Apps',
  tool: 'Tools',
  video: 'Videos',
  resource: 'Resources',
};

export const KINDS = Object.keys(KIND_LABEL) as Kind[];

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
export const short = (value: number) => compact.format(value).toLowerCase().replace('m', 'M');

/** Dates are read in UTC, so the server and every reader write the same one. */
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const formatDate = (date: string) => day.format(new Date(date));

/** The name of the site an address leads to. */
export const hostname = (url: string) => new URL(url).hostname.replace(/^www\./, '');

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;
