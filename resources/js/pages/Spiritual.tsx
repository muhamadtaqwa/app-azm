import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { router, useForm, usePage } from '@inertiajs/react';
import { motion, MotionConfig } from 'motion/react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Flower2,
  Leaf,
  Moon,
  Plus,
  Save,
  Sprout,
  Sun,
  Trash2,
} from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Modal } from '@/components/ui/dialog';
import { Field, Input, SelectField, Textarea } from '@/components/ui/field';
import { TabNav } from '@/components/ui/tabs';
import { Notice, Progress, SectionTitle, Stat } from '@/components/common';
import { ReflectionEditor } from '@/components/reflection-editor';
import { ReportPeriod, type ReportPeriodValue } from '@/components/report-period';
import { SunflowerStageIcon } from '@/components/sunflower-stage-icon';
import { calendarMonth, cn, dateLabel, dayLabel, months, num, percent, plannerDate, statuses } from '@/lib/utils';
import type { Plant, SpiritualMonth, SpiritualPageProps, Status, WorshipEntry } from '@/lib/types';

const SpiritualChart = lazy(() => import('@/components/spiritual-chart'));

const gardenColumns = ['Bulan', 'Tanaman', 'Konsistensi', 'Target tercapai', 'Halaman', 'Haid / jeda'];
const tabItems = [
  { value: 'garden', label: 'Ringkasan' },
  { value: 'tracker', label: 'Ceklis Harian' },
  { value: 'reflection', label: 'Refleksi' },
];
const monthlyQuestions = [
  'Apa yang saya syukuri bulan ini?',
  'Ibadah apa yang paling konsisten saya lakukan?',
  'Apa hambatan yang saya alami?',
  'Apa yang ingin saya perbaiki bulan depan?',
  'Apa pelajaran spiritual yang saya dapatkan?',
];
const annualQuestions = [
  'Bagaimana perkembangan diri saya selama satu tahun?',
  'Kebiasaan terbaik apa yang berhasil saya bangun?',
  'Apa tantangan terbesar yang saya alami?',
  'Hal apa yang paling saya syukuri?',
  'Apa harapan dan target ibadah tahun berikutnya?',
];
const statusTone: Record<Status, string> = {
  draft: 'bg-[#f0f1ea] text-[#69776b]',
  done: 'bg-[#dcebdc] text-[#356243]',
  haid: 'bg-[#eae2f4] text-[#7b6095]',
  pause: 'bg-[#f4e4e7] text-[#936975]',
};

function PlantTile({
  label,
  plant,
  progress,
  onClick,
}: {
  label: string;
  plant: Plant;
  progress: number;
  onClick?: () => void;
}) {
  const tones = ['#f0e9dc', '#e7efe1', '#deebd9', '#f7efd5', '#f6e6ae'];
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      className="group flex min-w-0 flex-col items-center rounded-xl border border-white/90 bg-white/75 px-2 py-2 text-center sm:rounded-2xl sm:py-3 sm:shadow-sm"
      aria-label={`${label}: ${plant.name}, ${percent(progress)}`}
    >
      <span className="text-xs font-semibold text-muted-foreground">{label}</span>
      <motion.div
        key={plant.stage}
        initial={{ scale: 0.78, opacity: 0.5 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 210, damping: 17 }}
        style={{ background: tones[plant.stage] }}
        className="mt-1.5 grid size-12 place-items-center rounded-2xl text-2xl sm:mt-2 sm:size-[74px] sm:rounded-[22px] sm:text-[42px]"
      >
        <SunflowerStageIcon plant={plant} />
      </motion.div>
      <span className="mt-1.5 line-clamp-2 min-h-8 text-xs font-semibold leading-4 sm:mt-2">
        {plant.name}
      </span>
      <span className="numeric text-xs text-muted-foreground">{percent(progress)}</span>
    </motion.button>
  );
}

function StatusBadge({ status, future }: { status: Status; future: boolean }) {
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold', future ? 'bg-[#f0f1ea] text-muted-foreground' : statusTone[status])}>
      {future ? 'Hari mendatang' : statuses[status]}
    </span>
  );
}

function WorshipDialog({
  entry,
  date,
  today,
  goal,
  excluded,
  onClose,
}: {
  entry?: WorshipEntry;
  date: string;
  today: string;
  goal: number;
  excluded: boolean;
  onClose: () => void;
}) {
  const f = useForm({
    date,
    night: entry?.night ?? false,
    duha: entry?.duha ?? false,
    ratib: entry?.ratib ?? false,
    skip_ratib: entry?.skip_ratib ?? false,
    pages: (entry?.pages ?? null) as number | null,
    status: (entry?.status ?? 'done') as Status,
    note: entry?.note ?? '',
  });
  const haid = f.data.status === 'haid';
  const pause = f.data.status === 'pause';
  const future = date > today;

  const setStatus = (next: Status) => {
    if (next === 'pause') {
      f.setData({ ...f.data, status: next, night: false, duha: false, ratib: false, skip_ratib: false, pages: null });
    } else if (next === 'haid') {
      f.setData({ ...f.data, status: next, night: false, duha: false });
    } else {
      f.setData('status', next);
    }
  };

  return (
    <Modal open onOpenChange={(v) => !v && onClose()} title="Catatan Harian">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          f.post('/ibadah/catatan', { preserveScroll: true, onSuccess: onClose });
        }}
        className="space-y-4"
      >
        <p className="-mt-2 text-sm text-muted-foreground">
          {dayLabel(date)}, {dateLabel(date)}
        </p>
        {future && (
          <div className="rounded-xl bg-[#f2eee1] p-3 text-xs text-muted-foreground">
            Hari mendatang tidak masuk perhitungan sampai tanggalnya tiba. Isi hanya jika diperlukan sebagai rencana.
          </div>
        )}
        <Field label="Status harian" error={f.errors.status}>
          <SelectField
            label="Status harian"
            value={f.data.status}
            options={Object.entries(statuses).map(([value, label]) => ({ value, label }))}
            onChange={(v) => setStatus(v as Status)}
          />
        </Field>
        {haid && (
          <div className="rounded-xl bg-[#eee6f5] p-3 text-xs leading-relaxed text-[#705d88]">
            Salat malam dan Duha dikecualikan.
            {excluded ? ' Target tilawah juga dikecualikan.' : ' Target tilawah tetap dihitung sesuai pengaturan.'}{' '}
            Ratib tetap dapat dilakukan atau dijeda.
          </div>
        )}
        {pause && <Notice>Seluruh ibadah pada hari ini dikecualikan dari perhitungan.</Notice>}
        <div className="space-y-2">
          {(
            [
              { key: 'night', title: 'Salat malam / Tahajud', sub: 'Waktu malam', icon: Moon, disabled: haid || pause },
              { key: 'duha', title: 'Salat Duha', sub: 'Waktu Duha', icon: Sun, disabled: haid || pause },
              { key: 'ratib', title: 'Membaca Ratib', sub: 'Setelah Subuh', icon: Leaf, disabled: pause || f.data.skip_ratib },
            ] as const
          ).map((x) => (
            <label
              key={x.key}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3',
                x.disabled ? 'bg-muted/50 opacity-60' : f.data[x.key] ? 'bg-[#edf4e9]' : 'bg-white',
              )}
            >
              <x.icon className="size-5 text-primary" />
              <div className="flex-1">
                <div className="text-sm font-semibold">{x.title}</div>
                {x.disabled && <div className="text-xs text-muted-foreground">Dikecualikan</div>}
              </div>
              <Checkbox
                checked={f.data[x.key]}
                disabled={x.disabled}
                onCheckedChange={(v) => f.setData(x.key, v === true)}
              />
            </label>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={f.data.skip_ratib}
            disabled={pause}
            onCheckedChange={(v) => {
              const checked = v === true;
              f.setData({ ...f.data, skip_ratib: checked, ratib: checked ? false : f.data.ratib });
            }}
          />
          Jeda membaca Ratib
        </label>
        <Field
          label="Halaman Al-Qur’an"
          htmlFor="pages"
          error={f.errors.pages}
          hint={
            haid && excluded
              ? 'Tetap dihitung ke khatam.'
              : `Target ${goal} halaman/hari`
          }
        >
          <Input
            id="pages"
            type="number"
            min={0}
            max={100000}
            inputMode="numeric"
            disabled={pause}
            value={f.data.pages ?? ''}
            onChange={(e) => f.setData('pages', e.target.value === '' ? null : Number(e.target.value))}
            placeholder="0"
          />
        </Field>
        <Field label="Catatan harian (opsional)" htmlFor="note" error={f.errors.note}>
          <Textarea
            id="note"
            maxLength={2000}
            value={f.data.note}
            onChange={(e) => f.setData('note', e.target.value)}
            placeholder="Apa yang ingin disyukuri hari ini?"
          />
        </Field>
        <div className="flex flex-wrap justify-between gap-2">
          {entry ? (
            <Button
              type="button"
              variant="danger"
              onClick={() => {
                if (confirm('Hapus catatan hari ini?')) {
                  router.delete('/ibadah/catatan/' + date, { preserveScroll: true, onSuccess: onClose });
                }
              }}
            >
              <Trash2 /> Hapus
            </Button>
          ) : (
            <span />
          )}
          <Button disabled={f.processing}>
            <Save />
            {f.processing ? 'Menyimpan…' : 'Simpan Catatan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function PeriodNavigator({ year, month, onChange, className }: { year: number; month?: number; onChange: (period: number) => void; className?: string }) {
  const period = month ?? year;
  const unit = month === undefined ? 'Tahun' : 'Bulan';

  return (
    <div className={cn('inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-white px-1', className)}>
      <Button variant="ghost" size="icon" className="size-8" disabled={year === 1 && (month === undefined || month === 1)} onClick={() => onChange(period - 1)} aria-label={`${unit} sebelumnya`}>
        <ChevronLeft />
      </Button>
      <span className="min-w-[8.5rem] text-center text-sm font-semibold" aria-live="polite">
        {month === undefined ? year : `${months[month - 1]} ${year}`}
      </span>
      <Button variant="ghost" size="icon" className="size-8" disabled={year === 9998 && (month === undefined || month === 12)} onClick={() => onChange(period + 1)} aria-label={`${unit} berikutnya`}>
        <ChevronRight />
      </Button>
    </div>
  );
}

function HabitIcon({ value, excluded }: { value: boolean; excluded: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex size-6 items-center justify-center rounded-lg',
        excluded ? 'bg-[#eee9f2] text-[#9e8bad]' : value ? 'bg-[#dfeee0] text-primary' : 'bg-[#f3f4ee] text-[#a7b1a5]',
      )}
    >
      {excluded ? <span>—</span> : value ? <Check className="size-4" /> : <span className="size-2 rounded-full bg-[#c8d0c4]" />}
    </span>
  );
}

export default function Spiritual(p: SpiritualPageProps) {
  const initialTab = p.initialTab === 'annual' || tabItems.some((item) => item.value === p.initialTab)
    ? p.initialTab : 'garden';
  const params = new URLSearchParams(usePage().url.split('?')[1]);
  const initialReportPeriod = params.get('period') === 'annual' ? 'annual' : 'monthly';
  const [tab, setTab] = useState(initialTab);
  const [month, setMonth] = useState(p.initialMonth ?? 1);
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const [reportPeriod, setReportPeriod] = useState<ReportPeriodValue>(initialReportPeriod);

  const initialDay = p.initialDay;
  const initialMonthDays = p.spiritual.months[(p.initialMonth ?? 1) - 1].days;

  useEffect(() => {
    setTab(initialTab);
    if (!p.initialMonth) return;
    setMonth(p.initialMonth);
    if (initialTab === 'tracker' && initialDay !== null && initialDay >= 1 && initialDay <= initialMonthDays) {
      setSelected(plannerDate(p.year, p.initialMonth, initialDay));
    } else {
      setSelected(null);
    }
  }, [initialTab, p.year, p.initialMonth, initialDay, initialMonthDays]);

  useEffect(() => setReportPeriod(initialReportPeriod), [initialReportPeriod]);

  const byDate = useMemo(() => Object.fromEntries(p.worship.map((x) => [x.date.slice(0, 10), x])), [p.worship]);
  const s = p.spiritual;
  const t = s.totals;
  const m = s.months[month - 1];
  const dateFor = (d: number) => plannerDate(p.year, month, d);
  const targetFor = (date: string) => p.targets[date] ?? p.settings;
  const todayInView = Number(s.today.slice(0, 4)) === p.year;
  const changeMonth = (targetMonth: number) => {
    const next = calendarMonth(p.year, targetMonth);
    if (next.year === p.year) {
      setMonth(next.month);
      return;
    }
    router.get('/ibadah', { ...next, tab }, { preserveState: true, preserveScroll: true });
  };
  const changeYear = (year: number) => {
    router.get('/ibadah', { year, month, tab, ...(tab === 'garden' && { period: 'annual' }) }, { preserveState: true, preserveScroll: true });
  };
  const goMonth = (n: number) => {
    setMonth(n);
    setTab('tracker');
  };
  const rates = s.months.map((x) => ({
    month: x.label,
    Konsistensi: x.consistency === null ? null : Math.round(x.consistency * 1000) / 10,
    Progres: Math.round(x.progress * 1000) / 10,
  }));
  const days = Array.from({ length: m.days }, (_, i) => dateFor(i + 1)).filter(
    (d) => filter === 'all' || (byDate[d]?.status ?? 'draft') === filter,
  );

  function monthlyStat(x: SpiritualMonth) {
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Konsistensi" value={percent(x.consistency)} icon={<Check />} />
        <Stat label="Progres Taman" value={percent(x.progress)} icon={<Sprout />} hint={`${x.done}/${x.plan}`} />
        <Stat label="Halaman Qur’an" value={num(x.pages)} icon={<BookOpen />} tone="lavender" />
        <Stat label="Hari Haid / Jeda" value={`${x.haid} / ${x.pause}`} tone="pink" icon={<Leaf />} />
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AppLayout title="Taman Ibadah">
        <div className="flex items-center justify-between gap-2">
          <h1 className="type-page">Taman Ibadah</h1>
          <div className="flex shrink-0 items-center gap-2">
            <Button asChild size="icon" variant="outline">
              <a href="/export/spiritual" aria-label="Unduh CSV" title="Unduh CSV">
                <Download aria-hidden="true" />
              </a>
            </Button>
            <Button size="icon" aria-label="Catat" title="Catat" onClick={() => setSelected(todayInView ? s.today : dateFor(1))}>
              <Plus aria-hidden="true" />
            </Button>
          </div>
        </div>
        <TabNav value={tab === 'annual' ? 'reflection' : tab} onChange={setTab} items={tabItems} />
        {tab === 'garden' && (
          <>
            <ReportPeriod value={reportPeriod} onChange={setReportPeriod} />
            {reportPeriod === 'annual'
              ? <PeriodNavigator year={p.year} onChange={changeYear} className="w-full justify-between" />
              : <PeriodNavigator year={p.year} month={month} onChange={changeMonth} className="w-full justify-between" />}
            {reportPeriod === 'annual' ? <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <Stat label="Konsistensi Tahunan" value={percent(t.consistency)} icon={<Check />} />
              <Stat label="Target Ibadah Tercapai" value={num(t.done)} hint={`dari ${num(t.plan)}`} icon={<Sprout />} />
              <Stat label="Halaman Qur’an" value={num(t.pages)} icon={<BookOpen />} tone="lavender" />
              <Stat label="Khatam tahun ini" value={p.tilawah.completed_in_year} tone="pink" icon={<Flower2 />} />
            </div> : <>
              {monthlyStat(m)}
              <Card className="space-y-3 p-3 sm:p-4">
                <SectionTitle title={`Rekap ${m.label} ${p.year}`} />
                <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                  {[
                    ['Hari dicatat', m.logged], ['Tahajud', m.night], ['Duha', m.duha],
                    ['Ratib', m.ratib], ['Hari tilawah', m.qdays], ['Target tercapai', `${m.done}/${m.plan}`],
                  ].map(([label, value]) => <div key={label} className="rounded-xl bg-muted p-2.5"><dt>{label}</dt><dd className="numeric font-semibold">{value}</dd></div>)}
                </dl>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => goMonth(month)}>Buka Ceklis Harian</Button>
                  <Button size="sm" variant="outline" onClick={() => setTab('reflection')}>Buka Refleksi Bulanan</Button>
                </div>
              </Card>
            </>}

            <div className="grid gap-3 sm:gap-4 xl:grid-cols-[1.4fr_1fr]">
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="botanical rounded-[20px] border border-[#dbe5d6] p-3.5 sm:p-4"
              >
                <SectionTitle title="Taman Bunga Matahari" />
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-4">
                  {s.months.map((x) => (
                    <PlantTile key={x.month} label={x.label} plant={x.plant} progress={x.progress} onClick={() => goMonth(x.month)} />
                  ))}
                </div>
              </motion.div>

              <Card className="space-y-3 p-3 sm:p-4">
                <SectionTitle title="Perjalanan Tilawah" />
                <div className="rounded-2xl bg-[#f1eee7] p-4">
                  <div className="text-xs text-muted-foreground">Putaran {p.tilawah.cycle} · {num(p.tilawah.completed)} khatam selesai</div>
                  <div className="type-value numeric mt-1">
                    {num(p.tilawah.pages)} <span className="text-base font-normal text-muted-foreground">/ {num(p.tilawah.target)} halaman</span>
                  </div>
                </div>
                {[
                  ['Khatam pertama', p.tilawah.first],
                  ['Khatam kedua', p.tilawah.second],
                ].map(([label, v], i) => (
                  <div key={String(label)}>
                    <div className="mb-2 flex justify-between text-sm font-semibold">
                      <span>{label}</span>
                      <span>{percent(Number(v))}</span>
                    </div>
                    <Progress value={Number(v)} tone={i ? 'lavender' : 'sage'} animate />
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['Sisa halaman', p.tilawah.remaining],
                    ['Perkiraan hari baca', p.tilawah.days_remaining],
                  ].map(([label, v]) => (
                    <div className="rounded-xl border border-border p-3" key={String(label)}>
                      <div className="text-xs text-muted-foreground">{label}</div>
                      <div className="type-value numeric mt-1">{v}</div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {reportPeriod === 'annual' && <>
            <div className="grid gap-3 sm:gap-4 xl:grid-cols-[1.4fr_1fr]">
              <Card className="p-3 sm:p-4">
                <SectionTitle title="Perkembangan Bulanan" />
                <div className="graph-wrap mt-3 h-60">
                  <Suspense fallback={<div className="grid h-full place-items-center text-xs text-muted-foreground">Memuat grafik…</div>}>
                    <SpiritualChart data={rates} />
                  </Suspense>
                </div>
              </Card>
              <Card className="p-3 sm:p-4">
                <SectionTitle title="Ibadah Tercatat" />
                <div className="mt-3 space-y-2.5">
                  {[
                    ['Tahajud', t.night],
                    ['Duha', t.duha],
                    ['Ratib', t.ratib],
                    ['Hari target tilawah tercapai', t.qmet],
                    ['Hari membaca Al-Qur’an', t.qdays],
                  ].map(([label, v]) => (
                    <div key={String(label)} className="flex justify-between gap-3 border-b border-border pb-2 text-sm">
                      <span>{label}</span>
                      <b className="numeric">{v}</b>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            <Card className="p-3 sm:p-4">
              <SectionTitle title={`Rekap Tahunan ${p.year}`} action={<Button size="sm" variant="outline" onClick={() => setTab('annual')}>Refleksi Tahunan</Button>} />
              <div className="report mt-3">
                <table className="table-basic">
                  <thead>
                    <tr>
                      {gardenColumns.map((label) => (
                        <th key={label} scope="col">{label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {s.months.map((x) => (
                      <tr key={x.month}>
                        <td data-label={gardenColumns[0]}>
                          <button className="font-semibold text-primary hover:underline" onClick={() => { setMonth(x.month); setReportPeriod('monthly'); }}>
                            {x.label}
                          </button>
                        </td>
                        <td data-label={gardenColumns[1]}>
                          <SunflowerStageIcon plant={x.plant} /> <span className="sr-only">{x.plant.name}, </span>{percent(x.progress)}
                        </td>
                        <td data-label={gardenColumns[2]}>{percent(x.consistency)}</td>
                        <td data-label={gardenColumns[3]}>{x.done}/{x.plan}</td>
                        <td data-label={gardenColumns[4]}>{x.pages}</td>
                        <td data-label={gardenColumns[5]}>{x.haid} / {x.pause}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            </>}
          </>
        )}

        {tab === 'tracker' && (
          <>
            <div className="grid gap-2 sm:flex sm:items-center sm:justify-between sm:gap-3">
              <PeriodNavigator year={p.year} month={month} onChange={changeMonth} className="max-sm:justify-between" />
              <div className="min-w-0 sm:w-44">
                <SelectField
                  label="Filter status"
                  className="h-10 text-sm"
                  value={filter}
                  onChange={setFilter}
                  options={[{ value: 'all', label: 'Semua hari' }, ...Object.entries(statuses).map(([value, label]) => ({ value, label }))]}
                />
              </div>
            </div>
            {monthlyStat(m)}
            <Card className="overflow-hidden">
              <div className="border-b border-border px-3 py-3 sm:px-5">
                <h2 className="type-section">Catatan Harian</h2>
              </div>
              <div className="hidden xl:block">
                <table className="table-basic">
                  <thead>
                    <tr>
                      <th>Tanggal / hari</th>
                      <th>Tahajud</th>
                      <th>Duha</th>
                      <th>Ratib</th>
                      <th>Halaman</th>
                      <th>Target tilawah</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {days.map((d) => {
                      const e = byDate[d];
                      const status = e?.status ?? 'draft';
                      const future = d > s.today;
                      const haid = status === 'haid';
                      const pause = status === 'pause';
                      const targetSettings = targetFor(d);
                      const excl = pause || (haid && targetSettings.haid_quran_excluded);
                      const target = future
                        ? '—'
                        : excl
                          ? 'Dikecualikan'
                          : status === 'draft'
                            ? 'Belum dicatat'
                            : (e?.pages ?? 0) >= targetSettings.daily_pages
                              ? 'Tercapai'
                              : 'Di bawah target';
                      return (
                        <tr key={d} className={cn(!future && haid && '!bg-[#f2ecf7]', !future && pause && '!bg-[#f9eff1]')}>
                          <td>
                            <p className="font-semibold">{dateLabel(d)}</p>
                            <p className="text-xs text-muted-foreground">{dayLabel(d)}</p>
                          </td>
                          <td><HabitIcon value={!!e?.night} excluded={!future && (haid || pause)} /></td>
                          <td><HabitIcon value={!!e?.duha} excluded={!future && (haid || pause)} /></td>
                          <td><HabitIcon value={!!e?.ratib} excluded={!future && (pause || !!e?.skip_ratib)} /></td>
                          <td>{pause ? '—' : (e?.pages ?? '—')}</td>
                          <td className="text-xs">{target}</td>
                          <td><StatusBadge status={status} future={future} /></td>
                          <td>
                            <Button variant="outline" size="sm" onClick={() => setSelected(d)}>
                              {e ? 'Edit' : 'Catat'}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="divide-y divide-border xl:hidden">
                {days.map((d) => {
                  const e = byDate[d];
                  const status = e?.status ?? 'draft';
                  const future = d > s.today;
                  const pause = status === 'pause';
                  const prayerExcluded = !future && (status === 'haid' || pause);
                  const ratibExcluded = !future && (pause || !!e?.skip_ratib);
                  return (
                    <button
                      key={d}
                      onClick={() => setSelected(d)}
                      className={cn(
                        'block w-full px-3 py-2.5 text-left hover:bg-muted sm:px-4',
                        !future && status === 'haid' && 'bg-[#f2ecf7]',
                        !future && pause && 'bg-[#f9eff1]',
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold sm:text-sm">
                          <time dateTime={d}>{dateLabel(d)}</time>
                          <span className="text-[11px] font-medium text-muted-foreground sm:text-xs"> · {dayLabel(d)}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1 whitespace-nowrap">
                          <StatusBadge status={status} future={future} />
                          <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
                        </span>
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:gap-x-3">
                        <span className="flex items-center gap-1">
                          <HabitIcon value={!!e?.night} excluded={prayerExcluded} />
                          Tahajud
                        </span>
                        <span className="flex items-center gap-1">
                          <HabitIcon value={!!e?.duha} excluded={prayerExcluded} />
                          Duha
                        </span>
                        <span className="flex items-center gap-1">
                          <HabitIcon value={!!e?.ratib} excluded={ratibExcluded} />
                          Ratib
                        </span>
                        <span className="numeric ml-auto whitespace-nowrap font-semibold">{pause ? '—' : (e?.pages ?? '—')} hlm</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {days.length === 0 && (
                <p className="p-6 text-center text-sm text-muted-foreground">Tidak ada hari dengan status tersebut.</p>
              )}
            </Card>
          </>
        )}

        {(tab === 'reflection' || tab === 'annual') && (
          <div role="group" aria-label="Periode refleksi" className="grid grid-cols-2 gap-2">
            <Button aria-pressed={tab === 'reflection'} variant={tab === 'reflection' ? 'default' : 'outline'} onClick={() => setTab('reflection')}>
              Bulanan
            </Button>
            <Button aria-pressed={tab === 'annual'} variant={tab === 'annual' ? 'default' : 'outline'} onClick={() => setTab('annual')}>
              Tahunan
            </Button>
          </div>
        )}

        {tab === 'reflection' && (
          <>
            <PeriodNavigator year={p.year} month={month} onChange={changeMonth} className="w-full justify-between" />
            {monthlyStat(m)}
            <ReflectionEditor
              key={`monthly-${p.year}-${month}`}
              kind="monthly"
              year={p.year}
              period={month}
              title={`Refleksi ${m.label} ${p.year}`}
              questions={monthlyQuestions}
              existing={p.reflections.find((x) => x.kind === 'monthly' && x.period === month)}
            />
          </>
        )}

        {tab === 'annual' && (
          <>
            <PeriodNavigator year={p.year} onChange={changeYear} className="w-full justify-between" />
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <Stat label="Target Tercapai" value={t.done} icon={<Check />} />
              <Stat label="Konsistensi" value={percent(t.consistency)} icon={<Sprout />} />
              <Stat label="Halaman Dibaca" value={num(t.pages)} icon={<BookOpen />} />
              <Stat label="Khatam" value={p.tilawah.completed_in_year} icon={<Flower2 />} />
            </div>
            <ReflectionEditor
              key={`annual-${p.year}`}
              kind="annual"
              year={p.year}
              period={0}
              title={`Refleksi Tahunan ${p.year}`}
              questions={annualQuestions}
              existing={p.reflections.find((x) => x.kind === 'annual')}
            />
          </>
        )}

        {selected && (
          <WorshipDialog
            key={selected}
            date={selected}
            entry={byDate[selected]}
            today={s.today}
            goal={targetFor(selected).daily_pages}
            excluded={targetFor(selected).haid_quran_excluded}
            onClose={() => setSelected(null)}
          />
        )}
      </AppLayout>
    </MotionConfig>
  );
}
