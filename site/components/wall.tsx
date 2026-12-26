'use client';

import { useEffect, useRef } from 'react';
import { NO_FILTERS, toSearch, type Filters } from '@/lib/browse';
import { catalog, type Kind } from '@/lib/catalog';
import { countWith, useFilters } from './filters';
import { plural } from './format';
import { Motif, type MotifName } from './motifs';
import classes from './wall.module.css';

interface Card {
  label: string;
  motif: MotifName;
  kind: Kind;
  group?: string;
}

/** The banner's cards, one per corner of the list, in the columns they stand in. */
const COLUMNS: Card[][] = [
  [
    { label: 'Inputs', motif: 'controls', kind: 'library', group: 'Inputs and Selection' },
    { label: 'Charts and maps', motif: 'rings', kind: 'library', group: 'Charts, Maps and Schedules' },
    { label: 'Overlays', motif: 'windows', kind: 'library', group: 'Layout and Overlays' },
    { label: 'Videos', motif: 'play', kind: 'video' },
  ],
  [
    { label: 'Templates', motif: 'code', kind: 'template' },
    { label: 'Data and tables', motif: 'table', kind: 'library', group: 'Data and Tables' },
    { label: 'Apps', motif: 'dashboard', kind: 'app' },
    { label: 'Resources', motif: 'links', kind: 'resource' },
  ],
  [
    { label: 'Media', motif: 'wave', kind: 'library', group: 'Media and Documents' },
    { label: 'Effects', motif: 'effects', kind: 'library', group: 'Effects and Animation' },
    { label: 'Feedback', motif: 'status', kind: 'library', group: 'Status and Feedback' },
    { label: 'Tools', motif: 'palette', kind: 'tool' },
  ],
];

/** The same corners for a README whose libraries are one list, with no `###` headings. */
const FLAT: Card[][] = [
  [
    { label: 'Libraries', motif: 'controls', kind: 'library' },
    { label: 'Videos', motif: 'play', kind: 'video' },
  ],
  [
    { label: 'Templates', motif: 'code', kind: 'template' },
    { label: 'Apps', motif: 'dashboard', kind: 'app' },
  ],
  [
    { label: 'Tools', motif: 'palette', kind: 'tool' },
    { label: 'Resources', motif: 'links', kind: 'resource' },
  ],
];

const grouped = catalog.entries.some(({ kind, group }) => kind === 'library' && group);

/** The groups are the README's headings: a card whose heading was renamed goes, instead of leading nowhere. */
const columns = (grouped ? COLUMNS : FLAT)
  .map((cards) => cards.filter(({ kind, group = null }) => countWith(NO_FILTERS, { kind, group }) > 0))
  .filter((cards) => cards.length > 0);

const EASE = 0.12;

/**
 * The wall is an index: each card leads to its part of the list and counts what the search finds
 * there. It leans towards the pointer; one frame loop, which stops when the lean has settled.
 */
export function Wall() {
  const { filters, update, showList } = useFilters();
  const wall = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = wall.current!;
    const hero = node.parentElement!;
    const media = window.matchMedia('(hover: hover) and (min-width: 62em) and (prefers-reduced-motion: no-preference)');
    const at = { x: 0, y: 0 };
    const to = { x: 0, y: 0 };
    let frame = 0;

    const step = () => {
      at.x += (to.x - at.x) * EASE;
      at.y += (to.y - at.y) * EASE;
      const settled = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) < 0.002;
      node.style.setProperty('--wall-x', at.x.toFixed(4));
      node.style.setProperty('--wall-y', at.y.toFixed(4));
      frame = settled ? 0 : requestAnimationFrame(step);
    };
    const go = (x: number, y: number) => {
      to.x = x;
      to.y = y;
      frame ||= requestAnimationFrame(step);
    };
    const move = (event: PointerEvent) => {
      if (media.matches && event.pointerType === 'mouse') {
        const box = hero.getBoundingClientRect();
        go(((event.clientX - box.left) / box.width) * 2 - 1, ((event.clientY - box.top) / box.height) * 2 - 1);
      }
    };
    const leave = () => go(0, 0);
    hero.addEventListener('pointermove', move);
    hero.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(frame);
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', leave);
    };
  }, []);

  const searching = Boolean(filters.query.trim() || filters.mantine);

  return (
    <nav ref={wall} className={classes.wall} aria-label="Parts of the list">
      <div className={classes.light} />
      <div className={classes.plane}>
        {columns.map((cards, column) => (
          <div key={column} className={classes.column}>
            {cards.map(({ label, motif, kind, group = null }, row) => {
              const patch: Partial<Filters> = { kind, group };
              const count = countWith(filters, patch);
              return (
                <a
                  key={label}
                  href={`${toSearch({ ...NO_FILTERS, ...patch })}#list`}
                  className={classes.card}
                  data-play
                  data-off={(searching && count === 0) || undefined}
                  data-found={(searching && count > 0) || undefined}
                  style={{ '--order': column + row * 1.6 }}
                  aria-label={`${label}, ${plural(count, 'project')}`}
                  onClick={(event) => {
                    if (!event.metaKey && !event.ctrlKey && !event.shiftKey) {
                      event.preventDefault();
                      update(patch);
                      showList();
                    }
                  }}
                >
                  <Motif name={motif} seed={`wall-${motif}`} className={classes.motif} />
                  <span className={classes.label}>
                    {label}
                    <span className={classes.count}>{count}</span>
                  </span>
                </a>
              );
            })}
          </div>
        ))}
      </div>
    </nav>
  );
}
