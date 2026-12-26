'use client';

import { useState } from 'react';
import { CoverFlow, useCoverFlow } from '@gfazioli/mantine-cover-flow';
import { ActionIcon, Button } from '@mantine/core';
import { IconArrowUpRight, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { spotlight } from '@/lib/browse';
import { catalog } from '@/lib/catalog';
import { Facts, Majors, Preview } from './entry-card';
import classes from './shelf.module.css';

const picks = spotlight(catalog.entries, catalog.generatedAt);
const middle = picks[Math.floor(picks.length / 2)];

/** The day's picks. Nobody chooses them: the date does, one project per owner. */
export function Shelf() {
  const [active, setActive] = useState(middle?.id);
  const controller = useCoverFlow();
  const entry = picks.find(({ id }) => id === active) ?? middle;
  if (!entry) {
    return null;
  }
  return (
    <section id="spotlight" className={classes.section} aria-labelledby="spotlight-title">
      <div className={classes.head}>
        <h2 id="spotlight-title" className="section-title">
          In the spotlight
        </h2>
        <p className="section-lead">
          {picks.length} projects, one per author, drawn from the list by the date. Other days bring others.
        </p>
      </div>
      <CoverFlow
        controller={controller}
        defaultValue={middle.id}
        onActiveChange={(value) => setActive(String(value))}
        ariaLabel="Projects in the spotlight"
        itemWidth={{ base: 300, sm: 440, lg: 560 }}
        ratio={800 / 420}
        angle={54}
        spacing={{ base: 0.24, sm: 0.3 }}
        depth={0.7}
        shade={0.45}
        radius="lg"
        reflectionOpacity={0.28}
        reflectionSize={0.32}
        className={classes.flow}
      >
        {picks.map((pick) => (
          <CoverFlow.Item key={pick.id} value={pick.id} label={pick.name} description={pick.description}>
            <Preview entry={pick} />
          </CoverFlow.Item>
        ))}
      </CoverFlow>
      <div className={classes.caption}>
        <ActionIcon variant="default" size={44} radius="xl" aria-label="Previous project" onClick={controller.previous}>
          <IconChevronLeft size={22} />
        </ActionIcon>
        <div className={classes.text}>
          <h3>{entry.name}</h3>
          <p>{entry.description}</p>
          <div className={classes.facts}>
            <Facts entry={entry} />
            <Majors entry={entry} />
          </div>
          <Button component="a" href={entry.url} rightSection={<IconArrowUpRight size={18} />}>
            Open {entry.name}
          </Button>
        </div>
        <ActionIcon variant="default" size={44} radius="xl" aria-label="Next project" onClick={controller.next}>
          <IconChevronRight size={22} />
        </ActionIcon>
      </div>
    </section>
  );
}
