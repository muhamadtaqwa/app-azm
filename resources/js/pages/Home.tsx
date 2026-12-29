import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowUpRight, BookOpen, CalendarCheck, ChevronLeft, ChevronRight, Coins, Plus, Wallet } from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { Progress, SectionTitle, Stat } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn, dateLabel, money, num, percent, plannerDate, statuses, todayInPlanner } from '@/lib/utils';
import type { ExpenseMonth, HomeProps, SpiritualMonth } from '@/lib/types';

function trackerLink(month: number, day?: number) {
  return '/ibadah?tab=tracker&month=' + month + (day === undefined ? '' : '&day=' + day);
}

function Calendar({ month, today, worship, changeMonth }: {
  month: SpiritualMonth;
  today: string;
  worship: HomeProps['worship'];
  changeMonth: (month: number) => void;
}) {
  const firstDay = new Date(plannerDate(month.month, 1) + 'T00:00:00Z').getUTCDay();
  const offset = (firstDay + 6) % 7;
  const entries = new Map(worship.map(entry => [entry.date.slice(0, 10), entry.status]));

  return (
    <Card className="p-3.5 sm:p-4">
      <SectionTitle title="Kalender ibadah" />
      <div className="mt-2 flex items-center justify-between gap-1">
        <Button variant="ghost" size="icon" aria-label="Bulan sebelumnya" disabled={month.month === 1} onClick={() => changeMonth(month.month - 1)}>
          <ChevronLeft />
        </Button>
        <span className="text-center text-sm font-semibold" aria-live="polite">{month.label} 2027</span>
        <Button variant="ghost" size="icon" aria-label="Bulan berikutnya" disabled={month.month === 12} onClick={() => changeMonth(month.month + 1)}>
          <ChevronRight />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(label => (
          <span key={label} className="pb-1 pt-2 text-[11px] font-medium text-muted-foreground">{label}</span>
        ))}
        {Array.from({ length: offset }, (_, index) => <span key={'offset-' + index} aria-hidden="true" />)}
        {Array.from({ length: month.days }, (_, index) => {
          const day = index + 1;
          const date = plannerDate(month.month, day);
          const status = entries.get(date);
          const recorded = status && status !== 'draft';

          return (
            <Link
              key={date}
              href={trackerLink(month.month, day)}
              aria-label={dateLabel(date) + ', ' + statuses[status ?? 'draft']}
              aria-current={date === today ? 'date' : undefined}
              className={cn(
                'numeric grid h-9 place-items-center rounded-lg text-xs transition-colors hover:bg-accent',
                recorded && 'bg-[#e4eee4] font-semibold text-[#315940]',
                date === today && 'bg-primary font-semibold text-white hover:bg-[#315b42]',
              )}
            >
              {day}
            </Link>
          );
        })}
      </div>
    </Card>
  );
}

function Activity({ month }: { month: SpiritualMonth }) {
  const counts = [
    { label: 'Tahajud', days: month.night, color: '#52866a' },
    { label: 'Duha', days: month.duha, color: '#bd8652' },
    { label: 'Ratib', days: month.ratib, color: '#8774ad' },
    { label: 'Tilawah', days: month.qdays, color: '#4e8990' },
  ];

  return (
    <Card className="space-y-4 p-3.5 sm:p-4">
      <SectionTitle title="Hari ibadah" action={
        <Link href={trackerLink(month.month)} className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-primary hover:underline">
          {month.label} <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      } />
      <dl className="space-y-3">
        {counts.map(({ label, days, color }) => (
          <div key={label} className="grid grid-cols-[4.25rem_minmax(0,1fr)_3.75rem] items-center gap-2 text-xs">
            <dt className="font-medium">{label}</dt>
            <dd className="h-1.5 overflow-hidden rounded-full bg-[#edf1eb]" aria-hidden="true">
              <div className="h-full rounded-full" style={{ width: (days / month.days) * 100 + '%', backgroundColor: color }} />
            </dd>
            <dd className="numeric text-right font-semibold">{num(days)} hari</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function Expenses({ month }: { month: ExpenseMonth }) {
  const categories = [
    { label: 'Umum', value: month.general, color: '#52866a' },
    { label: 'Dana pribadi', value: month.personal_expense, color: '#8774ad' },
    { label: 'Dana cadangan', value: month.reserve_use, color: '#c68b63' },
  ];
  let background = '#ebf0e9';
  if (month.expense > 0) {
    const generalEnd = month.general / month.expense * 100;
    const personalEnd = (month.general + month.personal_expense) / month.expense * 100;
    background = 'conic-gradient(' + categories[0].color + ' 0 ' + generalEnd + '%, '
      + categories[1].color + ' ' + generalEnd + '% ' + personalEnd + '%, '
      + categories[2].color + ' ' + personalEnd + '% 100%)';
  }

  return (
    <Card className="space-y-3 p-3.5 sm:p-4">
      <SectionTitle title="Pengeluaran" action={
        <Link href="/keuangan?tab=recap" aria-label="Buka rekap pengeluaran" className="grid size-9 place-items-center rounded-lg text-primary hover:bg-muted">
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      } />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="relative grid size-[5.25rem] shrink-0 place-items-center rounded-full" aria-hidden="true" style={{ background }}>
          <div className="size-[3.75rem] rounded-full bg-card" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{month.label}</p>
          <p className="type-value numeric mt-1">{money(month.expense)}</p>
        </div>
      </div>
      <dl className="space-y-1.5">
        {categories.map(({ label, value, color }) => (
          <div key={label} className="flex items-baseline justify-between gap-2 text-xs">
            <dt className="flex items-center gap-2">
              <span className="size-2 shrink-0 rounded-full" aria-hidden="true" style={{ backgroundColor: color }} />
              {label}
            </dt>
            <dd className="numeric text-right font-medium">{money(value)}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

export default function Home({ spiritual, finance, goldTarget, worship }: HomeProps) {
  const today = todayInPlanner(spiritual.today);
  const todayMonth = Number(today.slice(5, 7));
  const [month, setMonth] = useState(todayMonth);
  const totals = finance.totals;

  return (
    <AppLayout title="Beranda" dashboard>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="type-page">Beranda</h1>
        <Button asChild>
          <Link href={trackerLink(todayMonth, Number(today.slice(8, 10)))}><Plus /> Catat ibadah</Link>
        </Button>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_17rem] xl:grid-rows-[auto_1fr] 2xl:grid-cols-[minmax(0,1fr)_19rem]">
        <section aria-label="Ringkasan tahunan" className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          <Stat label="Konsistensi ibadah" value={percent(spiritual.totals.consistency)} icon={<CalendarCheck />} />
          <Stat label="Halaman Al-Qur’an" value={num(spiritual.totals.pages)} icon={<BookOpen />} tone="lavender" />
          <Stat label="Saldo kas bebas" value={money(totals.cash)} icon={<Wallet />} tone="cream" />
          <Stat label="Tabungan emas" value={money(totals.gold_balance)} icon={<Coins />} tone="pink" />
        </section>

        <aside aria-label="Kalender dan target" className="grid min-w-0 gap-4 sm:grid-cols-2 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:grid-cols-1">
          <Calendar month={spiritual.months[month - 1]} today={spiritual.today} worship={worship} changeMonth={setMonth} />
          <section className="rounded-2xl bg-[#294e40] p-4 text-[#f6faf4]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="type-section">Target emas</h2>
              <Link href="/keuangan?tab=savings" aria-label="Buka tabungan emas" className="grid size-9 place-items-center rounded-lg hover:bg-white/10">
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <p className="numeric mb-2 text-sm font-semibold">{money(totals.gold_balance)} <span className="text-[#d4e6d8]">/ {money(goldTarget)}</span></p>
            <Progress value={totals.gold_progress} />
          </section>
        </aside>

        <div className="grid min-w-0 gap-4 xl:col-start-1 xl:row-start-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <Activity month={spiritual.months[month - 1]} />
            <Expenses month={finance.months[month - 1]} />
          </div>

          <Card className="p-3.5 sm:p-4">
            <SectionTitle title="Taman spiritual" action={
              <Link href="/ibadah" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-primary hover:underline">
                Lihat taman <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            } />
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {spiritual.months.map(entry => (
                <Link
                  key={entry.month}
                  href={trackerLink(entry.month)}
                  aria-label={entry.label + ', ' + entry.plant.name + ', ' + percent(entry.progress)}
                  className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-[#f5f8f2] px-2 py-2 transition-colors hover:border-ring hover:bg-accent"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-base" aria-hidden="true">{entry.plant.emoji}</span>
                  <span className="min-w-0 text-xs font-semibold leading-tight">
                    {entry.label}
                    <span className="numeric mt-1 block font-medium text-muted-foreground">{percent(entry.progress)}</span>
                  </span>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
