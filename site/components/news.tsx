'use client';

import { Button } from '@mantine/core';
import { IconArrowUpRight } from '@tabler/icons-react';
import { NO_FILTERS } from '@/lib/browse';
import { catalog, type Entry } from '@/lib/catalog';
import { useFilters } from './filters';
import { formatDate, plural } from './format';
import { KindIcon } from './kind-icon';
import classes from './news.module.css';

const DAYS = 6;
const PER_DAY = 8;

/** The latest additions, gathered by the day they came in: a day may bring one or twenty. */
const days = Object.values(
  catalog.entries
    .filter((entry) => entry.addedAt)
    .sort((a, b) => Date.parse(b.addedAt!) - Date.parse(a.addedAt!))
    .reduce<Record<string, Entry[]>>((byDay, entry) => {
      (byDay[formatDate(entry.addedAt!)] ??= []).push(entry);
      return byDay;
    }, {})
).slice(0, DAYS);

const [latest, ...earlier] = catalog.mantine.releases;

export function News() {
  const { update, showList } = useFilters();
  return (
    <section id="new" className={classes.section} aria-labelledby="new-title">
      <div className={classes.added}>
        <h2 id="new-title" className="section-title">
          New in the list
        </h2>
        <ol className={classes.days}>
          {days.map((entries) => {
            const [date, month] = formatDate(entries[0].addedAt!).split(' ');
            return (
              <li key={`${date} ${month}`} className={classes.day}>
                <time dateTime={entries[0].addedAt!.slice(0, 10)} className={classes.date}>
                  <b>{date}</b> {month}
                </time>
                <ul className={classes.entries}>
                  {entries.slice(0, PER_DAY).map((entry) => (
                    <li key={entry.id}>
                      <a href={entry.url} className={classes.entry} title={entry.description}>
                        <KindIcon kind={entry.kind} size={16} stroke={1.8} />
                        {entry.name}
                      </a>
                      {entries.length === 1 && <span className={classes.about}>{entry.description}</span>}
                    </li>
                  ))}
                  {entries.length > PER_DAY && (
                    <li>
                      <button
                        type="button"
                        className={classes.rest}
                        onClick={() => {
                          update({ ...NO_FILTERS, sort: 'newest' });
                          showList();
                        }}
                      >
                        and {plural(entries.length - PER_DAY, 'other')}
                      </button>
                    </li>
                  )}
                </ul>
              </li>
            );
          })}
        </ol>
      </div>

      <div className={classes.releases}>
        <h2 className="section-title">Mantine releases</h2>
        {latest && (
          <a href={latest.url} className={classes.latest}>
            <span className={classes.tag}>{latest.tagName}</span>
            <span>Latest, {formatDate(latest.publishedAt)}</span>
            <span className={classes.notes}>
              Release notes <IconArrowUpRight size={18} aria-hidden />
            </span>
          </a>
        )}
        <ul className={classes.earlier}>
          {earlier.map((release) => (
            <li key={release.tagName}>
              <a href={release.url}>
                <b>{release.tagName}</b>
                <time dateTime={release.publishedAt.slice(0, 10)}>{formatDate(release.publishedAt)}</time>
              </a>
            </li>
          ))}
        </ul>
        <Button component="a" href="https://mantine.dev/changelog/all-releases/" variant="default" fullWidth>
          All releases
        </Button>
      </div>
    </section>
  );
}
