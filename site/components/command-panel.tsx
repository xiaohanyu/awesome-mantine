'use client';

import { useMemo, useState } from 'react';
import { Group, Highlight, Text } from '@mantine/core';
import { useHotkeys } from '@mantine/hooks';
import { Spotlight, spotlight } from '@mantine/spotlight';
import { IconSearch } from '@tabler/icons-react';
import { browse, NO_FILTERS } from '@/lib/browse';
import { catalog } from '@/lib/catalog';
import { KIND_LABEL, KINDS, short } from './format';
import { KindIcon } from './kind-icon';
import classes from './command-panel.module.css';

/** ⌘K: every entry, ranked by the same score as the list. */
export function CommandPanel() {
  const [query, setQuery] = useState('');
  // A slash is also text, so unlike ⌘K it does nothing inside a field.
  useHotkeys([['/', spotlight.open]]);
  const groups = useMemo(() => {
    const found = browse(catalog.entries, { ...NO_FILTERS, query });
    // While searching, the kind of the best answer comes first.
    const order = query.trim() ? [...new Set(found.map((entry) => entry.kind))] : KINDS;
    return order
      .map((kind) => ({ kind, entries: found.filter((entry) => entry.kind === kind) }))
      .filter(({ entries }) => entries.length > 0);
  }, [query]);

  return (
    <Spotlight.Root
      query={query}
      onQueryChange={setQuery}
      shortcut="mod + K"
      tagsToIgnore={[]}
      size={640}
      scrollable
      maxHeight="min(60vh, 480px)"
      classNames={{ content: classes.content }}
    >
      <Spotlight.Search
        placeholder={`Go to any of the ${catalog.entries.length} projects`}
        aria-label="Go to a project"
        leftSection={<IconSearch size={20} stroke={1.75} />}
      />
      <Spotlight.ActionsList>
        {groups.length === 0 && <Spotlight.Empty>Nothing in the list matches “{query.trim()}”.</Spotlight.Empty>}
        {groups.map(({ kind, entries }) => (
          <Spotlight.ActionsGroup key={kind} label={KIND_LABEL[kind]}>
            {entries.map((entry) => (
              <Spotlight.Action
                key={entry.id}
                className={classes.action}
                onClick={() => {
                  window.location.href = entry.url;
                }}
              >
                <Group wrap="nowrap" gap="sm" w="100%">
                  <KindIcon kind={entry.kind} size={20} stroke={1.6} className={classes.icon} />
                  <div className={classes.text}>
                    <Highlight highlight={query.trim().split(/\s+/)} fw={700} size="sm" component="span" className={classes.name}>
                      {entry.name}
                    </Highlight>
                    <Text size="xs" c="dimmed" lineClamp={1} component="span">
                      {entry.description}
                    </Text>
                  </div>
                  {entry.npm && entry.npm.mantine.length > 0 ? (
                    <Text size="xs" c="dimmed" component="span" className={classes.aside}>
                      Mantine {entry.npm.mantine.join(', ')}
                    </Text>
                  ) : (
                    entry.repo &&
                    entry.repo.stars > 0 && (
                      <Text size="xs" c="dimmed" component="span" className={classes.aside}>
                        {short(entry.repo.stars)} stars
                      </Text>
                    )
                  )}
                </Group>
              </Spotlight.Action>
            ))}
          </Spotlight.ActionsGroup>
        ))}
      </Spotlight.ActionsList>
    </Spotlight.Root>
  );
}
