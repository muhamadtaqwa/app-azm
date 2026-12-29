import { useEffect, useRef } from 'react';
import { Download, Ellipsis } from 'lucide-react';

export function CsvExportMenu({ href }: { href: string }) {
  const details = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      const menu = details.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false;
      }
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);

  return (
    <details
      ref={details}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !event.currentTarget.open) return;
        event.currentTarget.open = false;
        trigger.current?.focus();
      }}
    >
      <summary
        ref={trigger}
        aria-label="Opsi lainnya"
        className="grid size-10 cursor-pointer list-none place-items-center rounded-xl border border-border bg-white hover:bg-accent [&::-webkit-details-marker]:hidden"
      >
        <Ellipsis className="size-4" aria-hidden="true" />
      </summary>
      <div className="absolute left-0 top-full z-10 mt-1 w-max rounded-xl border border-border bg-white p-1 shadow-md">
        <a
          href={href}
          className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold hover:bg-accent"
          onClick={() => {
            if (details.current) details.current.open = false;
            trigger.current?.focus();
          }}
        >
          <Download className="size-4" aria-hidden="true" /> Unduh CSV
        </a>
      </div>
    </details>
  );
}
