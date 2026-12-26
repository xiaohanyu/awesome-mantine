'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button, CloseButton, Drawer, Indicator, Pill, Select, TextInput, UnstyledButton } from '@mantine/core';
import { useDebouncedValue, useDisclosure } from '@mantine/hooks';
import { IconAdjustmentsHorizontal, IconSearch } from '@tabler/icons-react';
import { NO_FILTERS, toSearch, type Filters, type Sort } from '@/lib/browse';
import { catalog, type Entry, type Kind } from '@/lib/catalog';
import { EntryCard } from './entry-card';
import { countWith, isFiltering, useFilters } from './filters';
import { KIND_LABEL, KINDS, plural } from './format';
import { KindIcon } from './kind-icon';
import { VersionControl } from './version-control';
import classes from './list.module.css';

const GROUPS = Object.fromEntries(
  KINDS.map((kind) => [
    kind,
    [...new Set(catalog.entries.filter((entry) => entry.kind === kind).map((entry) => entry.group))].filter((group) => group !== null),
  ])
) as Record<Kind, string[]>;

const SORTS: { value: Sort; label: string }[] = [
  { value: 'featured', label: 'README order' },
  { value: 'newest', label: 'Newest in the list' },
  { value: 'stars', label: 'Most stars' },
  { value: 'downloads', label: 'Most downloads' },
  { value: 'updated', label: 'Last updated' },
  { value: 'name', label: 'Name' },
];

function Kinds({ onChoose }: { onChoose?: () => void }) {
  const { filters, update } = useFilters();
  const row = (label: string, kind: Kind | null, group: string | null) => {
    const active = filters.kind === kind && filters.group === group;
    const count = countWith(filters, { kind, group });
    return (
      <UnstyledButton
        key={group ?? kind ?? 'all'}
        className={classes.kind}
        aria-pressed={active}
        data-nested={group ? true : undefined}
        data-empty={count === 0 || undefined}
        onClick={() => {
          update({ kind, group });
          onChoose?.();
        }}
      >
        {!group && kind && <KindIcon kind={kind} size={18} stroke={1.7} />}
        <span className={classes.kindLabel}>{label}</span>
        <span className={classes.kindCount}>{count}</span>
      </UnstyledButton>
    );
  };
  return (
    <div role="group" aria-label="Kind of project" className={classes.kinds}>
      {row('Everything', null, null)}
      {KINDS.map((kind) => (
        <div key={kind}>
          {row(KIND_LABEL[kind], kind, null)}
          {GROUPS[kind].map((group) => row(group, kind, group))}
        </div>
      ))}
    </div>
  );
}

/** What is filtering, each part with its way out. */
function activeFilters(filters: Filters) {
  const parts: { key: string; label: string; without: string; patch: Partial<Filters> }[] = [];
  if (filters.query.trim()) {
    parts.push({ key: 'query', label: `“${filters.query.trim()}”`, without: 'Clear the search', patch: { query: '' } });
  }
  if (filters.mantine) {
    parts.push({ key: 'mantine', label: `Mantine ${filters.mantine}`, without: 'Any Mantine version', patch: { mantine: null } });
  }
  if (filters.group || filters.kind) {
    parts.push({
      key: 'kind',
      label: filters.group ?? KIND_LABEL[filters.kind!],
      without: 'Every kind of project',
      patch: { kind: null, group: null },
    });
  }
  return parts;
}

function Nothing() {
  const { filters, update } = useFilters();
  const ways = activeFilters(filters)
    .map((part) => ({ ...part, count: countWith(filters, part.patch) }))
    .filter(({ count }) => count > 0);
  return (
    <div className={classes.nothing}>
      <div className={classes.ghosts} aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <h3>Nothing in the list matches</h3>
      <p>
        {ways.length > 0
          ? 'One change brings some projects back:'
          : 'Try a shorter word, or the name of what it does: table, chart, editor.'}
      </p>
      <div className={classes.ways}>
        {ways.map(({ key, without, patch, count }) => (
          <Button key={key} variant="default" onClick={() => update(patch)} rightSection={<b>{count}</b>}>
            {without}
          </Button>
        ))}
        <Button variant={ways.length > 0 ? 'subtle' : 'filled'} onClick={() => update(NO_FILTERS)}>
          Start again
        </Button>
      </div>
      <p>
        Know a project that belongs here? <a href="#suggest">Suggest&nbsp;it</a>.
      </p>
    </div>
  );
}

const PAGE = 24;

/** The cards, a page at a time. A change of filters starts from the first page again. */
function Cards({ entries }: { entries: Entry[] }) {
  const [shown, setShown] = useState(PAGE);
  const list = useRef<HTMLUListElement>(null);
  const left = entries.length - shown;
  return (
    <>
      <ul className={classes.grid} ref={list}>
        {entries.slice(0, shown).map((entry) => (
          <li key={entry.id}>
            <EntryCard entry={entry} />
          </li>
        ))}
      </ul>
      {left > 0 && (
        <div className={classes.next}>
          <Button
            size="md"
            onClick={() => {
              flushSync(() => setShown(shown + PAGE));
              list.current?.children[shown]?.querySelector<HTMLElement>('h3 a')?.focus({ preventScroll: true });
            }}
          >
            Show {Math.min(PAGE, left)} more
          </Button>
          <Button size="md" variant="default" onClick={() => setShown(entries.length)}>
            Show all {entries.length}
          </Button>
        </div>
      )}
    </>
  );
}

export function List() {
  const { filters, results, update } = useFilters();
  const [drawer, { open, close }] = useDisclosure();
  const active = activeFilters(filters);
  const total = plural(results.length, 'project');
  const [announced] = useDebouncedValue(total, 500);

  const sort = (
    <Select
      aria-label="Sort by"
      data={SORTS}
      value={filters.sort}
      allowDeselect={false}
      onChange={(value) => update({ sort: value as Sort })}
      comboboxProps={{ withinPortal: true }}
      className={classes.sort}
    />
  );

  return (
    <section id="list" className={classes.list} aria-labelledby="list-title">
      <div className={classes.inner}>
        <h2 id="list-title" className="section-title">
          The list
        </h2>
        <p className="section-lead">Search it, narrow it down, share the address: the filters are in it.</p>
      </div>

      <div className={classes.bar}>
        <div className={classes.barInner}>
          <TextInput
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Search the list"
            placeholder="Search the list"
            value={filters.query}
            onChange={(event) => update({ query: event.currentTarget.value })}
            leftSection={<IconSearch size={18} stroke={2} />}
            rightSection={filters.query && <CloseButton size="sm" aria-label="Clear the search" onClick={() => update({ query: '' })} />}
            className={classes.search}
          />
          <div className={classes.version}>
            <span>Works with Mantine</span>
            <VersionControl name="list-version" />
          </div>
          <div className={classes.barSort}>{sort}</div>
          <Indicator disabled={active.length === 0} label={active.length} size={18} className={classes.more}>
            <Button variant="default" onClick={open} leftSection={<IconAdjustmentsHorizontal size={18} />}>
              Filters
            </Button>
          </Indicator>
        </div>
      </div>

      <div id="results" className={classes.columns}>
        <aside className={classes.side}>
          <Kinds />
        </aside>
        <div className={classes.results}>
          <div className={classes.summary}>
            <p id="count" tabIndex={-1} className={classes.count}>
              {total}
            </p>
            {isFiltering(filters) &&
              active.map(({ key, label, patch }) => (
                <Pill key={key} size="md" withRemoveButton onRemove={() => update(patch)} removeButtonProps={{ 'aria-label': `Remove ${label}`, 'aria-hidden': false, tabIndex: 0 }} className={classes.pill}>
                  {label}
                </Pill>
              ))}
            <span role="status" className="visually-hidden">
              {announced}
            </span>
          </div>
          {filters.mantine && (
            <p className={classes.note}>
              Read from each package&rsquo;s peer dependencies. Templates, apps and tools declare none, so they are left out.
            </p>
          )}
          {results.length > 0 ? (
            <Cards key={toSearch(filters)} entries={results} />
          ) : (
            <Nothing />
          )}
        </div>
      </div>

      <Drawer opened={drawer} onClose={close} title="Filters" position="bottom" size="82%" radius="lg" classNames={{ title: classes.drawerTitle, body: classes.drawerBody }}>
        <div className={classes.drawerRow}>
          <span>Works with Mantine</span>
          <VersionControl name="drawer-version" />
        </div>
        <div className={classes.drawerRow}>
          <span>Sort</span>
          {sort}
        </div>
        <Kinds />
        <div className={classes.drawerFoot}>
          <Button variant="default" onClick={() => update(NO_FILTERS)}>
            Clear
          </Button>
          <Button onClick={close} flex={1}>
            Show {total}
          </Button>
        </div>
      </Drawer>
    </section>
  );
}
