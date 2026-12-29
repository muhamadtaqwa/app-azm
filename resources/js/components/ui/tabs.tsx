import * as Tabs from '@radix-ui/react-tabs';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function TabNav({
  value,
  onChange,
  items,
}: {
  value: string;
  onChange: (v: string) => void;
  items: { value: string; label: string; icon?: ReactNode }[];
}) {
  const cols =
    items.length === 3
      ? 'grid-cols-3'
      : items.length === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : items.length === 6
        ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-6'
        : 'grid-cols-2 sm:grid-flow-col sm:auto-cols-fr';

  return (
    <Tabs.Root value={value} onValueChange={onChange}>
      <Tabs.List
        aria-label="Navigasi modul"
        className={cn('grid w-full gap-1 rounded-2xl border border-border bg-white p-1', cols)}
      >
        {items.map((o) => (
          <Tabs.Trigger
            key={o.value}
            value={o.value}
            className="flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-1.5 py-2 text-center text-xs font-semibold leading-tight text-muted-foreground outline-none hover:bg-muted data-[state=active]:bg-[#dfeadb] data-[state=active]:text-[#34543f] max-sm:min-h-10 sm:px-2.5 sm:py-2.5 sm:text-sm"
          >
            {o.icon}
            <span className={items.length === 3 ? 'min-w-0 wrap-break-word' : 'truncate'}>{o.label}</span>
          </Tabs.Trigger>
        ))}
      </Tabs.List>
    </Tabs.Root>
  );
}
