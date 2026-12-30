import type { ReactNode } from 'react';
import { CheckCircle2, Inbox, Leaf } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';

export function Heading({ title, actions, actionsClassName }: { title: string; actions?: ReactNode; actionsClassName?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2 sm:gap-3">
      <h1 className="type-page">{title}</h1>
      {actions && <div className={cn('flex flex-wrap items-center gap-2', actionsClassName)}>{actions}</div>}
    </div>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="type-section">{title}</h2>
      {action}
    </div>
  );
}

export function Stat({
  label,
  value,
  icon,
  hint,
  tone = 'sage',
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  hint?: string;
  tone?: 'sage' | 'pink' | 'lavender' | 'cream';
}) {
  const colors = {
    sage: 'text-[#496b4e]',
    pink: 'text-[#a06c77]',
    lavender: 'text-[#7c6b95]',
    cream: 'text-[#92805b]',
  };
  return (
    <Card className="relative min-w-0 overflow-hidden p-3 sm:p-4">
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -bottom-3 -right-2.5 -rotate-12 opacity-[0.16] [&_svg]:size-16 [&_svg]:stroke-[1.6] sm:-bottom-4 sm:-right-3 sm:[&_svg]:size-20',
          colors[tone],
        )}
      >
        {icon ?? <Leaf />}
      </span>
      <div className="relative z-10 min-w-0">
        <span className="block text-xs font-semibold leading-tight text-muted-foreground sm:text-sm">{label}</span>
        <div className="type-value numeric mt-1.5 break-words sm:mt-2">{value}</div>
        {hint && <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{hint}</p>}
      </div>
    </Card>
  );
}

export function Progress({
  value,
  tone = 'sage',
  animate = false,
  className,
}: {
  value: number;
  tone?: 'sage' | 'pink' | 'lavender';
  animate?: boolean;
  className?: string;
}) {
  const bg = { sage: '#83a789', pink: '#cfa6ad', lavender: '#b0a0cb' }[tone];
  const width = `${Math.max(0, Math.min(100, value * 100))}%`;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(Math.max(0, Math.min(1, value)) * 100)}
      className={cn('h-2.5 overflow-hidden rounded-full bg-[#e8ece3]', className)}
    >
      <div
        style={{ background: bg, width }}
        className={cn('h-full rounded-full', animate && 'transition-[width] duration-700 ease-out')}
      />
    </div>
  );
}

export function Empty({ text = 'Belum ada catatan.', detail }: { text?: string; detail?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border p-5 text-center sm:p-8">
      <div className="grid size-9 place-items-center rounded-xl bg-muted text-primary sm:size-12 sm:rounded-2xl">
        <Inbox className="size-5" />
      </div>
      <p className="text-sm font-semibold sm:text-base">{text}</p>
      {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-xl bg-[#edf3e9] p-3 text-xs leading-relaxed text-[#45654b]">
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
      <span className="min-w-0">{children}</span>
    </div>
  );
}
