import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import { motion, MotionConfig } from 'motion/react';
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Flower2,
  Leaf,
  Moon,
  NotebookPen,
  Plus,
  Save,
  Settings2,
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
import { Heading, Notice, Progress, SectionTitle, Stat } from '@/components/common';
import { ReflectionEditor } from '@/components/reflection-editor';
import { cn, dateLabel, dayLabel, months, num, percent, plannerDate, statuses, todayInPlanner } from '@/lib/utils';
import type { Plant, SpiritualMonth, SpiritualPageProps, Status, WorshipEntry } from '@/lib/types';

const SpiritualChart = lazy(() => import('@/components/spiritual-chart'));

const gardenColumns = ['Bulan', 'Tanaman', 'Konsistensi', 'Target tercapai', 'Halaman', 'Haid / jeda'];
const tabItems = [
  { value: 'garden', label: 'Ringkasan Taman', icon: <Sprout className="size-4" /> },
  { value: 'tracker', label: 'Tracker Harian', icon: <CalendarDays className="size-4" /> },
  { value: 'reflection', label: 'Refleksi Bulanan', icon: <NotebookPen className="size-4" /> },
  { value: 'annual', label: 'Refleksi Tahunan', icon: <Flower2 className="size-4" /> },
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
  const tones = ['#f0e9dc', '#e7efe1', '#deebd9', '#d7e8db', '#f5e6e8', '#efdeeb'];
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
        {plant.emoji}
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
                <div className="text-xs text-muted-foreground">{x.disabled ? 'Dikecualikan' : x.sub}</div>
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
              ? 'Halaman yang dibaca tetap masuk jumlah khatam tanpa penilaian target harian.'
              : `Setelah Magrib · target ${goal} halaman/hari`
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

function MonthNavigator({ month, setMonth }: { month: number; setMonth: (n: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="icon" disabled={month === 1} onClick={() => setMonth(month - 1)} aria-label="Bulan sebelumnya">
        <ChevronLeft />
      </Button>
      <div className="w-40">
        <SelectField
          label="Bulan"
          value={String(month)}
          onChange={(v) => setMonth(Number(v))}
          options={months.map((label, i) => ({ label, value: String(i + 1) }))}
        />
      </div>
      <Button variant="outline" size="icon" disabled={month === 12} onClick={() => setMonth(month + 1)} aria-label="Bulan berikutnya">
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
  const [tab, setTab] = useState(tabItems.some((x) => x.value === p.initialTab) ? p.initialTab : 'garden');
  const [month, setMonth] = useState(p.initialMonth ?? 1);
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');

  const initialDay = Number(new URLSearchParams(usePage().url.split('?')[1]).get('day'));
  const initialMonthDays = p.spiritual.months[(p.initialMonth ?? 1) - 1].days;

  useEffect(() => {
    if (p.initialTab && tabItems.some((item) => item.value === p.initialTab)) {
      setTab(p.initialTab);
    }
    if (!p.initialMonth) return;
    setMonth(p.initialMonth);
    if (p.initialTab === 'tracker' && Number.isInteger(initialDay) && initialDay >= 1 && initialDay <= initialMonthDays) {
      setSelected(plannerDate(p.initialMonth, initialDay));
    }
  }, [p.initialTab, p.initialMonth, initialDay, initialMonthDays]);

  const byDate = useMemo(() => Object.fromEntries(p.worship.map((x) => [x.date.slice(0, 10), x])), [p.worship]);
  const s = p.spiritual;
  const t = s.totals;
  const m = s.months[month - 1];
  const dateFor = (d: number) => plannerDate(month, d);
  const goMonth = (n: number) => {
    setMonth(n);
    setTab('tracker');
  };
  const rates = s.months.map((x) => ({
    month: x.label.slice(0, 3),
    Konsistensi: x.consistency === null ? null : Math.round(x.consistency * 1000) / 10,
    Progres: Math.round(x.progress * 1000) / 10,
  }));
  const days = Array.from({ length: m.days }, (_, i) => dateFor(i + 1)).filter(
    (d) => filter === 'all' || (byDate[d]?.status ?? 'draft') === filter,
  );

  function monthlyStat(x: SpiritualMonth) {
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Konsistensi" value={percent(x.consistency)} icon={<Check />} hint="Ibadah yang dicatat" />
        <Stat label="Progres taman" value={percent(x.progress)} icon={<Sprout />} hint={`${x.done} dari ${x.plan} target`} />
        <Stat label="Halaman Qur’an" value={num(x.pages)} icon={<BookOpen />} tone="lavender" />
        <Stat label="Hari haid / jeda" value={`${x.haid} / ${x.pause}`} tone="pink" icon={<Leaf />} />
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AppLayout title="Taman Ibadah">
        <Heading
          title="Taman Ibadah"
          actionsClassName="max-sm:grid max-sm:w-full max-sm:grid-cols-3 max-sm:[&>*]:px-2"
          actions={
            <>
              <Button variant="outline" asChild>
                <a href="/export/spiritual">
                  <Download /> CSV
                </a>
              </Button>
              <Button asChild variant="outline">
                <Link href="/pengaturan">
                  <Settings2 /> Target
                </Link>
              </Button>
              <Button onClick={() => setSelected(todayInPlanner(s.today))}>
                <Plus /> Catat
              </Button>
            </>
          }
        />
        <TabNav value={tab} onChange={setTab} items={tabItems} />

        {tab === 'garden' && (
          <>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <Stat label="Konsistensi tahunan" value={percent(t.consistency)} hint="Hanya hari dicatat & berlaku" icon={<Check />} />
              <Stat label="Target ibadah tercapai" value={num(t.done)} hint={`dari ${num(t.plan)} target setahun`} icon={<Sprout />} />
              <Stat label="Halaman Qur’an" value={num(t.pages)} hint={`Sisa ${num(t.remaining)} halaman`} icon={<BookOpen />} tone="lavender" />
              <Stat label="Khatam" value={t.khatam} hint="Target 2 kali khatam" tone="pink" icon={<Flower2 />} />
            </div>

            <div className="grid gap-3 sm:gap-4 xl:grid-cols-[1.4fr_1fr]">
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="botanical rounded-[22px] border border-[#dbe5d6] p-3.5 sm:p-4"
              >
                <SectionTitle title="Taman Spiritual" />
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-4">
                  {s.months.map((x) => (
                    <PlantTile key={x.month} label={x.label} plant={x.plant} progress={x.progress} onClick={() => goMonth(x.month)} />
                  ))}
                </div>
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  Hari haid dan jeda yang dikecualikan tidak menurunkan konsistensi. Benih bukan kegagalan.
                </p>
              </motion.div>

              <Card className="space-y-3 p-3 sm:p-4">
                <SectionTitle title="Perjalanan Tilawah" />
                <div className="rounded-2xl bg-[#f1eee7] p-4">
                  <div className="text-xs text-muted-foreground">Halaman dibaca</div>
                  <div className="type-value numeric mt-1">
                    {num(t.pages)} <span className="text-base font-normal text-muted-foreground">/ {num(s.plan.target)}</span>
                  </div>
                </div>
                {[
                  ['Khatam pertama', t.first],
                  ['Khatam kedua', t.second],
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
                    ['Halaman/hari', p.settings.daily_pages],
                    ['Hari efektif', s.plan.effective],
                    ['Hari diperlukan', s.plan.needed],
                    ['Hari cadangan', s.plan.reserve],
                  ].map(([label, v]) => (
                    <div className="rounded-xl border border-border p-3" key={String(label)}>
                      <div className="text-xs text-muted-foreground">{label}</div>
                      <div className="type-value numeric mt-1">{v}</div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Perkiraan hari efektif berdasarkan asumsi {p.settings.haid_days} hari haid per bulan.
                </p>
              </Card>
            </div>

            <div className="grid gap-3 sm:gap-4 xl:grid-cols-[1.5fr_1fr]">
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
              <SectionTitle title="Rekap Bulanan" />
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
                          <button className="font-semibold text-primary hover:underline" onClick={() => goMonth(x.month)}>
                            {x.label}
                          </button>
                        </td>
                        <td data-label={gardenColumns[1]}>{x.plant.emoji} {percent(x.progress)}</td>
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
          </>
        )}

        {tab === 'tracker' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <MonthNavigator month={month} setMonth={setMonth} />
              <div className="w-44">
                <SelectField
                  label="Filter status"
                  value={filter}
                  onChange={setFilter}
                  options={[{ value: 'all', label: 'Semua hari' }, ...Object.entries(statuses).map(([value, label]) => ({ value, label }))]}
                />
              </div>
            </div>
            {monthlyStat(m)}
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 place-items-center rounded-xl bg-[#e9efe2] text-2xl sm:size-14 sm:rounded-2xl sm:text-3xl">
                    {m.plant.emoji}
                  </div>
                  <div>
                    <h2 className="type-section">{m.label} 2027</h2>
                  </div>
                </div>
                <Button variant="soft" onClick={() => setTab('reflection')}>
                  <NotebookPen /> Refleksi Bulanan
                </Button>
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
                      const excl = pause || (haid && p.settings.haid_quran_excluded);
                      const target = future
                        ? '—'
                        : excl
                          ? 'Dikecualikan'
                          : status === 'draft'
                            ? 'Belum dicatat'
                            : (e?.pages ?? 0) >= p.settings.daily_pages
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
                        'block w-full px-4 py-3 text-left hover:bg-muted',
                        !future && status === 'haid' && 'bg-[#f2ecf7]',
                        !future && pause && 'bg-[#f9eff1]',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold">{dateLabel(d)}</div>
                          <div className="text-xs text-muted-foreground">{dayLabel(d)}</div>
                        </div>
                        <StatusBadge status={status} future={future} />
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                        <span className="flex items-center gap-1.5">
                          <HabitIcon value={!!e?.night} excluded={prayerExcluded} />
                          Malam
                        </span>
                        <span className="flex items-center gap-1.5">
                          <HabitIcon value={!!e?.duha} excluded={prayerExcluded} />
                          Duha
                        </span>
                        <span className="flex items-center gap-1.5">
                          <HabitIcon value={!!e?.ratib} excluded={ratibExcluded} />
                          Ratib
                        </span>
                        <span className="ml-auto font-semibold">{pause ? '—' : (e?.pages ?? '—')} hlm</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              {days.length === 0 && (
                <p className="p-6 text-center text-sm text-muted-foreground">Tidak ada hari dengan status tersebut.</p>
              )}
            </Card>
            <Notice>
              Pilih tanggal untuk mencentang ibadah. Status “Selesai dicatat” memasukkan hari ke konsistensi; haid dan jeda mengikuti pengecualian.
            </Notice>
          </>
        )}

        {tab === 'reflection' && (
          <>
            <MonthNavigator month={month} setMonth={setMonth} />
            {monthlyStat(m)}
            <ReflectionEditor
              key={`monthly-${month}`}
              kind="monthly"
              period={month}
              title={`Refleksi ${m.label}`}
              questions={monthlyQuestions}
              existing={p.reflections.find((x) => x.kind === 'monthly' && x.period === month)}
            />
          </>
        )}

        {tab === 'annual' && (
          <>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <Stat label="Target tercapai" value={t.done} icon={<Check />} />
              <Stat label="Konsistensi" value={percent(t.consistency)} icon={<Sprout />} />
              <Stat label="Halaman dibaca" value={num(t.pages)} icon={<BookOpen />} />
              <Stat label="Khatam" value={t.khatam} icon={<Flower2 />} />
            </div>
            <ReflectionEditor
              kind="annual"
              period={0}
              title="Refleksi Tahunan"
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
            goal={p.settings.daily_pages}
            excluded={p.settings.haid_quran_excluded}
            onClose={() => setSelected(null)}
          />
        )}
      </AppLayout>
    </MotionConfig>
  );
}
