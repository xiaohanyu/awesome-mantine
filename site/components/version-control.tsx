'use client';

import { SegmentedControl } from '@mantine/core';
import { catalog } from '@/lib/catalog';
import { useFilters } from './filters';
import classes from './version-control.module.css';

/** "Which Mantine?": the question a README cannot answer. */
export function VersionControl({ name, onDark = false }: { name: string; onDark?: boolean }) {
  const { filters, update } = useFilters();
  return (
    <SegmentedControl
      name={name}
      size="sm"
      withItemsBorders={false}
      radius="md"
      aria-label="Works with Mantine version"
      value={String(filters.mantine ?? 'any')}
      onChange={(value) => update({ mantine: Number(value) || null })}
      data={[{ value: 'any', label: 'Any' }, ...catalog.mantine.majors.map((major) => ({ value: String(major), label: String(major) }))]}
      classNames={{ root: classes.root, indicator: classes.indicator, label: classes.label }}
      mod={{ dark: onDark }}
    />
  );
}
