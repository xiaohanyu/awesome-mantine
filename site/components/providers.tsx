'use client';

import type { ReactNode } from 'react';
import { MantineProvider } from '@mantine/core';
import { cssVariablesResolver, theme } from '@/theme';
import { CommandPanel } from './command-panel';
import { FiltersProvider } from './filters';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver} defaultColorScheme="auto">
      <FiltersProvider>
        {children}
        <CommandPanel />
      </FiltersProvider>
    </MantineProvider>
  );
}
