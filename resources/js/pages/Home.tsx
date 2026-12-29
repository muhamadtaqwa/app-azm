import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { ArrowUpRight, CalendarCheck, ChevronLeft, ChevronRight, ReceiptText, Wallet } from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { Progress, SectionTitle, Stat } from '@/components/common';
import { SunflowerStageIcon } from '@/components/sunflower-stage-icon';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn, dateLabel, money, percent, plannerDate, statuses } from '@/lib/utils';
import type { HomeProps, SharedProps, SpiritualMonth } from '@/lib/types';

const greetingDate = new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeZone: 'Asia/Jakarta' });
const greetingTime = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Jakarta', timeZoneName: 'short',
});
const jakartaDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta', dateStyle: 'short' });

function Greeting({ today }: { today: string }) {
  const { auth } = usePage<SharedProps>().props;
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const minute = 60_000;
    const timer = window.setTimeout(() => setNow(new Date()), minute - Date.now() % minute);
    return () => window.clearTimeout(timer);
  }, [now]);

  return (
    <div className="space-y-2 rounded-2xl bg-[#294e40] p-3.5 text-[#f6faf4]">
      <h1 className="type-page wrap-break-word">Halo, {auth.user?.name ?? 'Sahabat'}</h1>
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#d4e6d8] sm:text-sm">
        <time dateTime={today}>
          {greetingDate.format(new Date(today + 'T00:00:00+07:00'))}
        </time>
        <time dateTime={now.toISOString()} className="numeric shrink-0 whitespace-nowrap">
          {greetingTime.format(now)}
        </time>
      </div>
    </div>
  );
}

function trackerLink(year: number, month: number) {
  return `/ibadah?tab=tracker&year=${year}&month=${month}`;
}

function Calendar({ month, today, worship, changeMonth }: {
  month: SpiritualMonth;
  today: string;
  worship: HomeProps['worship'];
  changeMonth: (month: number) => void;
}) {
  const year = Number(today.slice(0, 4));
  const firstDay = new Date(plannerDate(year, month.month, 1) + 'T00:00:00Z').getUTCDay();
  const offset = (firstDay + 6) % 7;
  const entries = new Map(worship.map(entry => [entry.date.slice(0, 10), entry.status]));

  return (
    <Card className="flex flex-col p-3">
      <SectionTitle title="Kalender Ibadah" />
      <div className="mt-1.5 flex items-center justify-between gap-1">
        <Button variant="ghost" size="icon" aria-label="Bulan sebelumnya" disabled={month.month === 1} onClick={() => changeMonth(month.month - 1)}>
          <ChevronLeft />
        </Button>
        <span className="text-center text-sm font-semibold" aria-live="polite">{month.label} {year}</span>
        <Button variant="ghost" size="icon" aria-label="Bulan berikutnya" disabled={month.month === 12} onClick={() => changeMonth(month.month + 1)}>
          <ChevronRight />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(label => (
          <span key={label} className="pb-0.5 pt-1 text-[11px] font-medium text-muted-foreground">{label}</span>
        ))}
      </div>
      <div className="grid flex-1 grid-cols-7 gap-0.5 text-center xl:auto-rows-fr xl:items-center">
        {Array.from({ length: offset }, (_, index) => <span key={'offset-' + index} aria-hidden="true" />)}
        {Array.from({ length: month.days }, (_, index) => {
          const day = index + 1;
          const date = plannerDate(year, month.month, day);
          const status = entries.get(date);
          const recorded = status && status !== 'draft';

          return (
            <time
              key={date}
              dateTime={date}
              title={`${dateLabel(date)}, ${statuses[status ?? 'draft']}`}
              aria-current={date === today ? 'date' : undefined}
              className={cn(
                'numeric grid h-8 place-items-center rounded-lg text-xs',
                recorded && 'bg-[#e4eee4] font-semibold text-[#315940]',
                date === today && 'bg-primary font-semibold text-white',
              )}
            >
              {day}
            </time>
          );
        })}
      </div>
    </Card>
  );
}

export default function Home({ spiritual, finance, goldTarget, worship }: HomeProps) {
  const today = spiritual.today;
  const year = Number(today.slice(0, 4));
  const todayMonth = Number(today.slice(5, 7));
  const [month, setMonth] = useState(todayMonth);
  const todayStatus = worship.find((entry) => entry.date === today)?.status ?? 'draft';
  const todayCounts = spiritual.today_counts;
  const totals = finance.totals;
  const [liveDate] = useState(() => jakartaDay.format(new Date()) === today);

  useEffect(() => {
    if (!liveDate) return;
    const refreshAfterMidnight = () => {
      if (jakartaDay.format(new Date()) !== today) router.reload({ only: ['spiritual', 'finance', 'worship', 'goldTarget'] });
    };
    refreshAfterMidnight();
    window.addEventListener('focus', refreshAfterMidnight);
    const timer = window.setInterval(refreshAfterMidnight, 60_000);
    return () => {
      window.removeEventListener('focus', refreshAfterMidnight);
      window.clearInterval(timer);
    };
  }, [today, liveDate]);

  useEffect(() => setMonth(todayMonth), [todayMonth]);

  return (
    <AppLayout title="Beranda" dashboard>
      <Greeting today={today} />

      <section aria-label="Ringkasan Beranda" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Ibadah Hari Ini"
          value={todayCounts.eligible > 0 ? `${todayCounts.done} dari ${todayCounts.eligible}` : '—'}
          hint={statuses[todayStatus]}
          icon={<CalendarCheck />}
        />
        <Stat label="Pengeluaran Hari Ini" value={money(finance.todayExpense)} icon={<ReceiptText />} tone="pink" />
        <Stat label="Uang Tersedia" value={money(totals.cash)} icon={<Wallet />} tone="cream" />
        <div className="min-w-0 space-y-1.5 rounded-2xl bg-[#294e40] p-3 text-[#f6faf4] sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="type-section">Target Emas</h2>
            <Link href="/keuangan?tab=savings" aria-label="Buka tabungan emas" className="grid size-6 shrink-0 place-items-center rounded-lg hover:bg-white/10">
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <p className="type-value numeric break-words">{money(totals.gold_balance)}</p>
          <p className="numeric text-xs text-[#d4e6d8]">dari {money(goldTarget)}</p>
          <Progress value={totals.gold_progress} />
        </div>
      </section>

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Calendar month={spiritual.months[month - 1]} today={today} worship={worship} changeMonth={setMonth} />
        <Card className="p-3">
          <SectionTitle title="Taman Bunga Matahari" action={
            <Link href="/ibadah" className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-primary hover:underline">
              Lihat taman <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          } />
          <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {spiritual.months.map(entry => (
              <Link
                key={entry.month}
                href={trackerLink(year, entry.month)}
                aria-label={entry.label + ', ' + entry.plant.name + ', ' + percent(entry.progress)}
                className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-[#f5f8f2] px-2 py-1.5 transition-colors hover:border-ring hover:bg-accent"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white text-sm">
                  <SunflowerStageIcon plant={entry.plant} />
                </span>
                <span className="min-w-0 text-xs font-semibold leading-tight">
                  {entry.label}
                  <span className="numeric mt-0.5 block font-medium text-muted-foreground">{percent(entry.progress)}</span>
                </span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
