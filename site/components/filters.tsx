'use client';

import { createContext, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { browse, fromSearch, NO_FILTERS, toSearch, type Filters } from '@/lib/browse';
import { catalog, type Entry } from '@/lib/catalog';

interface FiltersContextValue {
  filters: Filters;
  /** The list, one render behind while someone types. */
  results: Entry[];
  update: (patch: Partial<Filters>) => void;
  /** Scrolls to the results and moves the focus to its count. */
  showList: () => void;
}

const FiltersContext = createContext<FiltersContextValue | null>(null);

export function useFilters() {
  const value = useContext(FiltersContext);
  if (!value) {
    throw new Error('useFilters needs a FiltersProvider');
  }
  return value;
}

/** How many entries the filters would leave with a part of them changed. */
export const countWith = (filters: Filters, patch: Partial<Filters>) =>
  browse(catalog.entries, { ...filters, ...patch, sort: 'featured' }).length;

export const isFiltering = ({ query, kind, group, mantine }: Filters) =>
  Boolean(query.trim() || kind || group || mantine);

function scrollToResults(behavior?: ScrollBehavior) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('results')?.scrollIntoView({ behavior: behavior ?? (still ? 'auto' : 'smooth') });
}

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const deferred = useDeferredValue(filters);
  const results = useMemo(() => browse(catalog.entries, deferred), [deferred]);
  const touched = useRef(false);

  // The address is read after hydration: the exported page knows nothing of it.
  useEffect(() => {
    const read = () => setFilters(fromSearch(window.location.search));
    read();
    if (isFiltering(fromSearch(window.location.search))) {
      requestAnimationFrame(() => scrollToResults('auto'));
    }
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);

  // Browsers limit how often an address may change, so typing writes it once it pauses.
  useEffect(() => {
    if (!touched.current) {
      return undefined;
    }
    const timer = setTimeout(() => {
      const { pathname, hash } = window.location;
      window.history.replaceState(null, '', `${pathname}${toSearch(filters)}${hash}`);
    }, 250);
    return () => clearTimeout(timer);
  }, [filters]);

  const update = useCallback((patch: Partial<Filters>) => {
    touched.current = true;
    setFilters((current) => ({ ...current, ...patch }));
  }, []);

  const showList = useCallback(() => {
    scrollToResults();
    document.getElementById('count')?.focus({ preventScroll: true });
  }, []);

  const value = useMemo(() => ({ filters, results, update, showList }), [filters, results, update, showList]);
  return <FiltersContext value={value}>{children}</FiltersContext>;
}
