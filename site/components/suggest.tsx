import { Button } from '@mantine/core';
import { IconGitPullRequest } from '@tabler/icons-react';
import { catalog, REPOSITORY } from '@/lib/catalog';
import { formatDate } from './format';
import classes from './suggest.module.css';

const BUILT_WITH = [
  ['Cover Flow', 'mantine-cover-flow'],
  ['Scheme Transition', 'mantine-scheme-transition'],
  ['Border Animate', 'mantine-border-animate'],
].map(([name, id]) => ({ name, url: catalog.entries.find((entry) => entry.id === id)?.url }));

export function Suggest() {
  return (
    <section id="suggest" className={classes.suggest} aria-labelledby="suggest-title">
      <div className={classes.inner}>
        <div>
          <h2 id="suggest-title">Suggest a project</h2>
          <p>
            Built something with Mantine, or found something useful? Add one line to the README: GitHub makes the fork and the pull request
            for you.
          </p>
          <div className={classes.buttons}>
            <Button component="a" href={`${REPOSITORY}/edit/main/README.md`} size="md" color="gray.0" c="blue.9" autoContrast leftSection={<IconGitPullRequest size={20} />}>
              Edit the README
            </Button>
            <Button component="a" href={`${REPOSITORY}/blob/main/CONTRIBUTING.md`} size="md" variant="outline" className={classes.outline}>
              Read the guidelines
            </Button>
          </div>
        </div>
        <div className={classes.line} aria-hidden>
          <code>
            - [<b>Your project</b>](https://…) - What it does, in one line.
          </code>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className={classes.footer}>
      <p>
        <a href={REPOSITORY}>Awesome Mantine</a> is kept by <a href="https://github.com/xiaohanyu">xiaohanyu</a> and{' '}
        <a href={`${REPOSITORY}/graphs/contributors`}>its contributors</a>. Numbers from GitHub and npm, {formatDate(catalog.generatedAt)}.
      </p>
      <p>
        Built with <a href="https://mantine.dev">Mantine</a> and components from this list:{' '}
        {BUILT_WITH.map(({ name, url }, index) => (
          <span key={name}>
            {index > 0 && ', '}
            <a href={url}>{name}</a>
          </span>
        ))}
        .
      </p>
    </footer>
  );
}
