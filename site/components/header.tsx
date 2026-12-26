'use client';

import { SchemeToggle } from '@gfazioli/mantine-scheme-transition';
import { ActionIcon, Button, Kbd } from '@mantine/core';
import { useOs } from '@mantine/hooks';
import { spotlight } from '@mantine/spotlight';
import { IconBrandGithub, IconSearch } from '@tabler/icons-react';
import { REPOSITORY } from '@/lib/catalog';
import { Mark } from './mark';
import classes from './header.module.css';

const LINKS = [
  ['#list', 'The list'],
  ['#spotlight', 'Spotlight'],
  ['#new', 'New'],
  ['#suggest', 'Suggest'],
];

export function Header() {
  const os = useOs({ getValueInEffect: true });
  const apple = os === 'macos' || os === 'ios' || os === 'undetermined';
  return (
    <header className={classes.header}>
      <a href="#top" className={classes.brand}>
        <Mark size={30} />
        <span>Awesome Mantine</span>
      </a>
      <nav aria-label="Sections" className={classes.nav}>
        {LINKS.map(([href, label]) => (
          <a key={href} href={href} className={classes.link}>
            {label}
          </a>
        ))}
      </nav>
      <div className={classes.tools}>
        <Button
          variant="default"
          size="sm"
          className={classes.jump}
          leftSection={<IconSearch size={16} stroke={2} />}
          rightSection={<Kbd className={classes.kbd}>{apple ? '⌘ K' : 'Ctrl K'}</Kbd>}
          onClick={spotlight.open}
        >
          Go to
        </Button>
        <ActionIcon variant="default" size={36} className={`${classes.icon} ${classes.jumpSmall}`} aria-label="Go to a project" onClick={spotlight.open}>
          <IconSearch size={18} stroke={2} />
        </ActionIcon>
        <ActionIcon variant="default" size={36} className={classes.icon} component="a" href={REPOSITORY} aria-label="The list on GitHub">
          <IconBrandGithub size={19} stroke={1.75} />
        </ActionIcon>
        <SchemeToggle variant="default" size={36} className={classes.icon} aria-label="Switch between light and dark" />
      </div>
    </header>
  );
}
