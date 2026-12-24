import { createTheme, type CSSVariablesResolver, type MantineColorsTuple } from '@mantine/core';

/** Mantine's dark scale, moved from neutral grey to the banner's navy. */
const navy: MantineColorsTuple = [
  '#d6e0ee',
  '#b4c3d9',
  '#8fa3c0',
  '#6079a0',
  '#2f4364',
  '#22344f',
  '#15243c',
  '#0b1628',
  '#070f1d',
  '#040914',
];

export const theme = createTheme({
  fontFamily: 'var(--font-sans), system-ui, sans-serif',
  fontFamilyMonospace: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  headings: { fontFamily: 'var(--font-sans), system-ui, sans-serif', fontWeight: '900' },
  colors: { dark: navy },
  primaryColor: 'blue',
  // White on blue 6 is 3.6:1; on blue 8 it is 5:1.
  primaryShade: 8,
  defaultRadius: 'md',
  cursorType: 'pointer',
  respectReducedMotion: true,
});

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: { '--mantine-color-text': '#0b1a33', '--mantine-color-dimmed': '#4a5a70', '--mantine-color-placeholder': '#5b6b82', '--mantine-color-body': '#f7fafd' },
  dark: { '--mantine-color-text': '#e3ebf6', '--mantine-color-placeholder': '#8fa3c0', '--mantine-color-dimmed': '#a3b4cc' },
});
