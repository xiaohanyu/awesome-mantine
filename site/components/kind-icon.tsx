import { IconAppWindow, IconBook, IconComponents, IconPlayerPlay, IconTemplate, IconTools, type IconProps } from '@tabler/icons-react';
import type { Kind } from '@/lib/catalog';

const ICONS = {
  library: IconComponents,
  template: IconTemplate,
  app: IconAppWindow,
  tool: IconTools,
  video: IconPlayerPlay,
  resource: IconBook,
} satisfies Record<Kind, unknown>;

export function KindIcon({ kind, ...props }: { kind: Kind } & IconProps) {
  const Icon = ICONS[kind];
  return <Icon aria-hidden {...props} />;
}
