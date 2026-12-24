'use client';

import { memo } from 'react';
import { CopyButton, UnstyledButton } from '@mantine/core';
import { IconBrandGithub, IconCheck, IconCopy, IconDownload, IconStar, IconWorld } from '@tabler/icons-react';
import { asset, catalog, type Entry } from '@/lib/catalog';
import { formatDate, hostname, KIND_LABEL, short } from './format';
import { Artwork } from './motifs';
import classes from './entry-card.module.css';

export function Preview({ entry, eager = false }: { entry: Entry; eager?: boolean }) {
  return entry.preview ? (
    <img src={asset(entry.preview)} alt="" width={800} height={420} loading={eager ? 'eager' : 'lazy'} decoding="async" className={classes.image} />
  ) : (
    <Artwork entry={entry} />
  );
}

/** Stars, weekly downloads and last commit; what is unknown or zero is left out. */
export function Facts({ entry }: { entry: Entry }) {
  const { repo, npm } = entry;
  return (
    <div className={classes.facts}>
      {repo && repo.stars > 0 && (
        <span title={`${repo.stars.toLocaleString('en')} GitHub stars`}>
          <IconStar size={15} stroke={2} aria-hidden />
          {short(repo.stars)}
          <span className={classes.hidden}> stars</span>
        </span>
      )}
      {npm && Boolean(npm.weeklyDownloads) && (
        <span title={`${npm.weeklyDownloads!.toLocaleString('en')} npm downloads a week`}>
          <IconDownload size={15} stroke={2} aria-hidden />
          {short(npm.weeklyDownloads!)}/week
          <span className={classes.hidden}> downloads</span>
        </span>
      )}
      {repo && (
        <span title="Last commit">
          <span className={classes.hidden}>Last commit </span>
          {formatDate(repo.lastCommitAt)}
        </span>
      )}
    </div>
  );
}

export function Majors({ entry }: { entry: Entry }) {
  const majors = entry.npm?.mantine ?? [];
  if (majors.length === 0) {
    return null;
  }
  return (
    <span className={classes.majors}>
      Mantine
      {majors.map((major) => (
        <span key={major} className={classes.major} data-current={major === catalog.mantine.major || undefined}>
          {major}
        </span>
      ))}
    </span>
  );
}

/** Shows the package, whose name is the part that differs, and copies the whole command. */
export function Install({ name }: { name: string }) {
  const command = `npm install ${name}`;
  return (
    <CopyButton value={command} timeout={1800}>
      {({ copied, copy }) => (
        <UnstyledButton className={classes.install} data-copied={copied || undefined} onClick={copy} title={command} aria-label={`Copy: ${command}`}>
          <code>{copied ? 'npm install copied' : name}</code>
          {copied ? <IconCheck size={16} stroke={2.4} aria-hidden /> : <IconCopy size={16} stroke={1.9} aria-hidden />}
          <span role="status" className={classes.hidden}>
            {copied ? `${command}, copied` : ''}
          </span>
        </UnstyledButton>
      )}
    </CopyButton>
  );
}

export const EntryCard = memo(function EntryCard({ entry }: { entry: Entry }) {
  // The name leads to the project; its repository gets a link of its own when that is elsewhere.
  const source = entry.repo && entry.repo.url !== entry.url.replace(/\/$/, '') ? entry.repo : null;
  return (
    <article className={classes.card} data-play>
      <div className={classes.picture}>
        <Preview entry={entry} />
      </div>
      <div className={classes.body}>
        <div className={classes.top}>
          <span className={classes.group}>{entry.group ?? KIND_LABEL[entry.kind]}</span>
          <Majors entry={entry} />
        </div>
        <h3 className={classes.name}>
          <a href={entry.url}>{entry.name}</a>
        </h3>
        <p className={classes.description}>{entry.description}</p>
        <Facts entry={entry} />
        <div className={classes.foot}>
          {entry.npm ? (
            <Install name={entry.npm.install} />
          ) : (
            <span className={classes.place}>
              {entry.repo && !source ? (
                <IconBrandGithub size={16} stroke={1.8} aria-hidden />
              ) : (
                <IconWorld size={16} stroke={1.8} aria-hidden />
              )}
              <span>{entry.repo && !source ? entry.repo.name : hostname(entry.url)}</span>
            </span>
          )}
          {source && (
            <a href={source.url} className={classes.source} aria-label={`${entry.name} on GitHub`}>
              <IconBrandGithub size={18} stroke={1.8} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
});
