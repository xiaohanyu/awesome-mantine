import type { Metadata, Viewport } from 'next';
import { Nunito_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { ColorSchemeScript, mantineHtmlProps } from '@mantine/core';
import { Providers } from '@/components/providers';
import { catalog } from '@/lib/catalog';

import '@mantine/core/styles.css';
import '@mantine/spotlight/styles.css';
import '@gfazioli/mantine-border-animate/styles.css';
import '@gfazioli/mantine-cover-flow/styles.css';
import '@gfazioli/mantine-scheme-transition/styles.css';
import './globals.css';

// Downloaded at build time and served from the site itself.
const sans = Nunito_Sans({ subsets: ['latin'], weight: 'variable', variable: '--font-sans', display: 'swap' });

const ADDRESS = 'https://xiaohanyu.github.io/awesome-mantine/';
const title = 'Awesome Mantine: components, templates and apps built with Mantine';
const description = `Search ${catalog.entries.length} Mantine libraries, templates, tools and apps. Filter by kind and by the Mantine version they support, and copy the install command.`;
const image = { url: `${ADDRESS}og.png`, width: 1200, height: 630, alt: 'Awesome Mantine: components, templates and apps built with Mantine' };

export const metadata: Metadata = {
  metadataBase: new URL(ADDRESS),
  title,
  description,
  alternates: { canonical: ADDRESS },
  openGraph: { type: 'website', url: ADDRESS, siteName: 'Awesome Mantine', title, description, images: [image] },
  twitter: { card: 'summary_large_image', title, description, images: [image] },
};

export const viewport: Viewport = {
  themeColor: '#0a1830',
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" {...mantineHtmlProps} className={sans.variable}>
      <head>
        <ColorSchemeScript defaultColorScheme="auto" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
