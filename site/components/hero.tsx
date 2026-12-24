'use client';

import { useRef, useState } from 'react';
import { BorderAnimate } from '@gfazioli/mantine-border-animate';
import { Button, CloseButton, TextInput } from '@mantine/core';
import { IconArrowDown, IconSearch } from '@tabler/icons-react';
import { catalog } from '@/lib/catalog';
import { countWith, useFilters } from './filters';
import { plural, short } from './format';
import { Header } from './header';
import { VersionControl } from './version-control';
import { Wall } from './wall';
import classes from './hero.module.css';

const { entries, mantine } = catalog;
const current = entries.filter((entry) => entry.npm?.mantine.includes(mantine.major)).length;
const downloads = entries.reduce((sum, entry) => sum + (entry.npm?.weeklyDownloads ?? 0), 0);

export function Hero() {
  const { filters, update, showList } = useFilters();
  const [lap, setLap] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const count = countWith(filters, {});

  return (
    <div className={classes.hero} id="top">
      <Header />
      <section className={classes.body} aria-labelledby="title">
        <h1 id="title" className={classes.title}>
          <span className={classes.awesome}>Awesome</span>{' '}
          <span className={classes.mantine}>Mantine</span>
        </h1>
        <p className={classes.lead}>Components, templates and apps built with Mantine. Find the one you need.</p>

        <form
          role="search"
          className={classes.search}
          onSubmit={(event) => {
            event.preventDefault();
            showList();
          }}
        >
          <BorderAnimate
            variant="beam"
            beamMode="comet"
            tail={40}
            duration={1.8}
            iterations={1}
            animate={lap}
            show={lap}
            borderWidth={3}
            offset={3}
            radius={19}
            blur={0}
            colorStops={[
              { color: '#ffffff', position: 0 },
              { color: 'cyan.3', position: 40 },
              { color: 'blue.4', position: 100 },
            ]}
            onComplete={() => setLap(false)}
          >
            <TextInput
              ref={input}
              w="100%"
              type="text"
              enterKeyHint="search"
              autoComplete="off"
              aria-label="Search the list"
              placeholder="Table, editor, Next.js..."
              value={filters.query}
              onFocus={() => setLap(true)}
              onChange={(event) => update({ query: event.currentTarget.value })}
              leftSection={<IconSearch size={24} stroke={2} />}
              leftSectionWidth={60}
              rightSectionWidth="auto"
              rightSection={
                <div className={classes.actions}>
                  {filters.query && (
                    <CloseButton
                      aria-label="Clear the search"
                      onClick={() => {
                        update({ query: '' });
                        input.current?.focus();
                      }}
                    />
                  )}
                  <Button type="submit" size="md" radius="md" rightSection={<IconArrowDown size={18} />} aria-label={`Show ${plural(count, 'project')}`}>
                    <span className={classes.show}>Show&nbsp;</span>
                    {count}
                  </Button>
                </div>
              }
              classNames={{ input: classes.input, section: classes.section }}
            />
          </BorderAnimate>
        </form>

        <div className={classes.version}>
          <span>Works with Mantine</span>
          <VersionControl name="hero-version" onDark />
        </div>

        <dl className={classes.numbers}>
          <div>
            <dd>{entries.length}</dd>
            <dt>projects in the list</dt>
          </div>
          <div>
            <dd>{current}</dd>
            <dt>packages for Mantine {mantine.major}</dt>
          </div>
          <div>
            <dd>{short(downloads)}</dd>
            <dt>npm downloads a week</dt>
          </div>
        </dl>
      </section>
      <Wall />
    </div>
  );
}
