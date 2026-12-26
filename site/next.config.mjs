/**
 * A fully static export, for GitHub Pages. NEXT_PUBLIC_BASE_PATH is the path the site is
 * served from: "/awesome-mantine" on xiaohanyu.github.io, empty in development.
 */
export default {
  output: 'export',
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? '',
  trailingSlash: true,
  images: { unoptimized: true },
  agentRules: false,
  experimental: { optimizePackageImports: ['@mantine/core', '@mantine/hooks', '@tabler/icons-react'] },
};
