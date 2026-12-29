import { lazy, Suspense, useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Coins,
  Download,
  Landmark,
  Pencil,
  Plus,
  ReceiptText,
  Shield,
  ShoppingBag,
  Trash2,
  Wallet,
} from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SelectField } from '@/components/ui/field';
import { Empty, Progress, SectionTitle, Stat } from '@/components/common';
import { LedgerDialog, type LedgerDraft } from '@/components/ledger-dialog';
import { ReflectionEditor } from '@/components/reflection-editor';
import { ReportPeriod, type ReportPeriodValue } from '@/components/report-period';
import { catLabel, cn, dateLabel, kinds, money, months, percent, plannerDate, weekStart } from '@/lib/utils';
import type { FinancePageProps, Kind, LedgerEntry } from '@/lib/types';

const FinanceChart = lazy(() => import('@/components/finance-chart'));

const ledgerColumns = ['Tanggal', 'Minggu', 'Kategori', 'Rincian', 'Nominal', 'Keterangan', 'Aksi'];
const personalColumns = ['Bulan', 'Saldo awal', 'Setoran', 'Skincare', 'Makeup', 'Pakaian', 'Lainnya', 'Saldo akhir'];
const goldColumns = ['Minggu', 'Tanggal', 'Setoran emas', 'Akumulasi emas', 'Target emas'];
const reserveColumns = ['Minggu', 'Tanggal', 'Setoran cadangan', 'Penggunaan', 'Saldo cadangan'];
const summaryColumns = ['Bulan', 'Pemasukan', 'Pengeluaran', 'Setor pribadi', 'Setor emas', 'Setor cadangan', 'Kas akhir', 'Saldo total', 'Evaluasi'];
const sections = [
  { value: 'overview', label: 'Ringkasan' },
  {
    value: 'weekly', label: 'Transaksi', views: [
      { value: 'weekly', label: 'Mingguan' },
      { value: 'income', label: 'Pemasukan' },
    ],
  },
  {
    value: 'personal', label: 'Dana & Tabungan', views: [
      { value: 'personal', label: 'Dana Pribadi' },
      { value: 'savings', label: 'Tabungan Emas' },
      { value: 'reserve', label: 'Dana Cadangan' },
    ],
  },
  { value: 'recap', label: 'Rekap' },
];
const transactionKindsByView: Partial<Record<string, Kind>> = {
  income: 'income',
  personal: 'personal_transfer',
  savings: 'gold_transfer',
  reserve: 'reserve_transfer',
};

function Transactions({
  entries,
  onEdit,
  title = 'Riwayat Transaksi',
}: {
  entries: LedgerEntry[];
  onEdit: (e: LedgerEntry) => void;
  title?: string;
}) {
  return (
    <Card className="p-3 sm:p-4">
      <SectionTitle title={title} />
      {entries.length === 0 ? (
        <div className="mt-4">
          <Empty text="Belum ada transaksi" detail="Catatan baru akan otomatis terhubung ke rekap." />
        </div>
      ) : (
        <div className="report mt-3">
          <table className="table-basic">
            <thead>
              <tr>
                {ledgerColumns.map((label) => (
                  <th key={label} scope="col">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td data-label={ledgerColumns[0]}>{dateLabel(e.date)}</td>
                  <td data-label={ledgerColumns[1]}>{dateLabel(weekStart(e.date))}</td>
                  <td data-label={ledgerColumns[2]}>
                    <div className="font-semibold">{catLabel(e.kind, e.category)}</div>
                    <div className="text-xs text-muted-foreground">{kinds[e.kind]}</div>
                  </td>
                  <td data-label={ledgerColumns[3]} className="max-w-[180px] whitespace-normal">{e.detail || '—'}</td>
                  <td data-label={ledgerColumns[4]} className="numeric font-semibold">{money(e.amount)}</td>
                  <td data-label={ledgerColumns[5]} className="max-w-[180px] whitespace-normal text-muted-foreground">{e.note || '—'}</td>
                  <td data-label={ledgerColumns[6]}>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" aria-label="Edit transaksi" onClick={() => onEdit(e)}>
                        <Pencil />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-destructive"
                        aria-label="Hapus transaksi"
                        onClick={() => {
                          if (confirm('Hapus transaksi ini? Saldo dan rekap akan diperbarui.')) {
                            router.delete('/keuangan/transaksi/' + e.id, { preserveScroll: true });
                          }
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default function Finance(p: FinancePageProps) {
  const f = p.finance;
  const t = f.totals;
  const date = p.today;
  const currentWeek = weekStart(date);
  const weekIndex = Math.max(0, f.weeks.findIndex(item => item.start === (p.initialWeek ?? currentWeek)));
  const [tab, setTab] = useState(p.initialTab);
  const [evaluation, setEvaluation] = useState(p.initialMonth);
  const [reportPeriod, setReportPeriod] = useState<ReportPeriodValue>('monthly');
  const [draft, setDraft] = useState<LedgerDraft | null>(null);

  useEffect(() => {
    setTab(p.initialTab);
    setEvaluation(p.initialMonth);
  }, [p.initialTab, p.year, p.initialMonth]);

  const section = sections.find(({ value, views }) => value === tab || views?.some((view) => view.value === tab)) ?? sections[0];
  const isGoldView = tab === 'savings';
  const fundColumns = isGoldView ? goldColumns : reserveColumns;
  const fundTitle = isGoldView ? 'Tabungan Emas' : 'Dana Cadangan';
  const w = f.weeks[weekIndex];
  const selectedMonth = f.months[evaluation - 1];
  const budgetRemaining = t.weekly_allowance - t.budget_total;
  const addTransaction = () => setDraft({
    kind: transactionKindsByView[tab] ?? 'expense',
    date: tab === 'weekly' ? (w.start === currentWeek ? date : w.start)
      : tab === 'recap' || String(p.year) !== date.slice(0, 4)
        ? plannerDate(p.year, evaluation, 1) : date,
  });
  const changeWeek = (delta: number) => {
    const next = f.weeks[weekIndex + delta];
    const monday = new Date(w.start + 'T00:00:00Z');
    monday.setUTCDate(monday.getUTCDate() + delta * 7);
    router.get('/keuangan', { year: next ? p.year : p.year + delta, tab: 'weekly', week: next?.start ?? monday.toISOString().slice(0, 10) }, { preserveScroll: true });
  };
  const edit = (entry: LedgerEntry) => setDraft({ kind: entry.kind, date: entry.date, entry });
  const budget = [
    { label: 'Bensin', budget: w.budget.budget_fuel, actual: w.fuel },
    { label: 'Makan siang (3 hari)', budget: w.budget.budget_lunch, actual: w.lunch },
    { label: 'Jajan dan camilan', budget: w.budget.budget_snack, actual: w.snack },
    { label: 'Dana kebutuhan pribadi', budget: w.budget.budget_personal, actual: w.personal_transfer },
    { label: 'Tabungan emas', budget: w.budget.budget_gold, actual: w.gold_transfer },
    { label: 'Dana cadangan', budget: w.budget.budget_reserve, actual: w.reserve_transfer },
  ];
  const chart = f.months.map((m) => ({
    month: m.label,
    Pemasukan: m.income,
    Pengeluaran: m.expense,
  }));
  const yearEntries = p.ledger.filter(entry => Number(entry.date.slice(0, 4)) === p.year);
  const incomeEntries = yearEntries.filter((x) => x.kind === 'income');
  const personalEntries = yearEntries.filter((x) => x.kind === 'personal_transfer' || x.kind === 'personal_expense');
  const fundEntries = yearEntries.filter(({ kind }) => isGoldView ? kind === 'gold_transfer' : kind === 'reserve_transfer' || kind === 'reserve_use');
  const weekEntries = p.ledger.filter((x) => x.date >= w.start && x.date <= w.end);

  const topStats = (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Stat label="Total Pemasukan" value={money(t.income)} icon={<ArrowDownLeft />} />
      <Stat label="Pengeluaran Konsumsi" value={money(t.expense)} icon={<ArrowUpRight />} tone="pink" />
      <Stat label="Uang Tersedia" value={money(t.cash)} icon={<Wallet />} tone="cream" />
      <Stat label="Total Saldo" value={money(t.total_balance)} icon={<Landmark />} tone="lavender" />
    </div>
  );

  return (
    <AppLayout title="Keuangan">
      <div className="flex items-center justify-between gap-2">
        <h1 className="type-page">Keuangan</h1>
        <div className="flex shrink-0 items-center gap-2">
          <Button asChild size="icon" variant="outline">
            <a href="/export/finance" aria-label="Unduh CSV" title="Unduh CSV">
              <Download aria-hidden="true" />
            </a>
          </Button>
          <Button size="icon" aria-label="Catat transaksi" title="Catat transaksi" onClick={addTransaction}>
            <Plus aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <SelectField label="Bagian Keuangan" className="h-10 text-sm font-semibold" value={section.value} onChange={setTab} options={sections} />
        <SelectField label="Tahun keuangan" className="h-10 text-sm" value={String(p.year)}
          options={p.years.map(year => ({ value: String(year), label: String(year) }))}
          onChange={year => router.get('/keuangan', { year, tab, month: evaluation })} />
      </div>
      {section.views && (
        <div
          role="group"
          aria-label={section.label}
          className={cn('grid gap-2', section.views.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}
        >
          {section.views.map((view) => (
            <Button
              key={view.value}
              aria-pressed={tab === view.value}
              variant={tab === view.value ? 'default' : 'outline'}
              className="whitespace-normal px-1 text-xs leading-tight sm:text-sm"
              onClick={() => setTab(view.value)}
            >
              {view.label}
            </Button>
          ))}
        </div>
      )}

      {tab === 'overview' && (
        <>
          <section aria-label="Ringkasan saldo dan transaksi" className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <Stat label="Total Pemasukan" value={money(t.income)} icon={<ArrowDownLeft />} />
            <Stat label="Pengeluaran Konsumsi" value={money(t.expense)} icon={<ArrowUpRight />} tone="pink" />
            <Stat label="Total Saldo" value={money(t.total_balance)} icon={<Landmark />} tone="lavender" />
            <Stat label="Uang Tersedia" value={money(t.cash)} icon={<Wallet />} tone="cream" />
            <Stat label="Dana Pribadi" value={money(t.personal_balance)} icon={<ShoppingBag />} tone="pink" />
            <Stat label="Dana Cadangan" value={money(t.reserve_balance)} icon={<Shield />} tone="sage" />
          </section>
          <div className="grid gap-3 sm:gap-4 xl:grid-cols-[1.35fr_1fr]">
            <Card className="p-3 sm:p-4">
              <SectionTitle title="Arus Keuangan" />
              <div className="graph-wrap mt-3 h-60">
                <Suspense fallback={<div className="grid h-full place-items-center text-xs text-muted-foreground">Memuat grafik…</div>}>
                  <FinanceChart data={chart} />
                </Suspense>
              </div>
            </Card>
            <Card className="space-y-3 p-3 sm:p-4">
              <SectionTitle title="Target Emas" />
              <div className="subtle-pink rounded-2xl p-3.5 sm:p-4">
                <div className="text-xs font-semibold text-muted-foreground sm:text-sm">Terkumpul</div>
                <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <div className="type-value numeric">{money(t.gold_balance)}</div>
                  <div className="numeric text-xs text-muted-foreground">dari {money(t.gold_target)}</div>
                </div>
              </div>
              <div className="flex justify-between text-sm font-semibold">
                <span>Pencapaian</span>
                <span>{percent(t.gold_progress)}</span>
              </div>
              <Progress value={t.gold_progress} tone="pink" />
              <p className="text-xs text-muted-foreground">Sisa target {money(t.gold_remaining)}</p>
            </Card>
          </div>
          <Card className="p-3 sm:p-4">
            <SectionTitle
              title="Anggaran Mingguan"
              action={
                <Button size="sm" variant="outline" onClick={() => setTab('weekly')}>
                  Lihat Mingguan
                </Button>
              }
            />
            <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm font-semibold">
              <span className="numeric">Total anggaran {money(t.budget_total)}</span>
              <span className={cn('numeric', budgetRemaining < 0 && 'text-destructive')}>
                Sisa anggaran {money(budgetRemaining)}
              </span>
            </div>
          </Card>
        </>
      )}

      {tab === 'income' && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Total Pemasukan" value={money(t.income)} icon={<ArrowDownLeft />} />
            <Stat label="Rencana Uang Saku Mingguan" value={money(t.weekly_allowance)} icon={<Wallet />} />
          </div>
          <Transactions entries={incomeEntries} onEdit={edit} title="Pemasukan" />
        </>
      )}

      {tab === 'weekly' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button size="icon" variant="outline" aria-label="Minggu sebelumnya" disabled={p.year === 1 && weekIndex === 0} onClick={() => changeWeek(-1)}>
                <ChevronLeft />
              </Button>
              <span className="inline-flex h-10 min-w-[7.5rem] items-center justify-center rounded-xl border border-border bg-white px-3 text-sm font-semibold" aria-live="polite">
                Minggu {w.week}
              </span>
              <Button size="icon" variant="outline" aria-label="Minggu berikutnya" disabled={p.year === 9998 && weekIndex === f.weeks.length - 1} onClick={() => changeWeek(1)}>
                <ChevronRight />
              </Button>
            </div>
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <CalendarDays className="size-4" />
              {dateLabel(w.start)} – {dateLabel(w.end)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Pemasukan Minggu Ini" value={money(w.income)} icon={<ArrowDownLeft />} />
            <Stat label="Pengeluaran Konsumsi" value={money(w.expense)} icon={<ReceiptText />} tone="pink" />
          </div>
          <Card className="p-3 sm:p-4">
            <SectionTitle title="Anggaran Mingguan" />
            <p className="mt-1 text-xs text-muted-foreground">Minggu {w.week} · Rencana uang saku {money(w.budget.weekly_allowance)}</p>
            <div className="mt-4 space-y-3">
              {budget.map((b) => {
                const over = b.actual > b.budget;
                return (
                  <div
                    key={b.label}
                    className={cn('rounded-xl border p-3', over ? 'border-[#e6bdc4] bg-[#fcf1f2]' : 'border-border bg-[#fdfefb]')}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold">{b.label}</div>
                        <div className="text-xs text-muted-foreground">
                          Anggaran {money(b.budget)} · Aktual {money(b.actual)}
                        </div>
                      </div>
                      <span className={cn('numeric text-xs font-semibold', over ? 'text-destructive' : 'text-primary')}>
                        {over ? 'Lebih ' : 'Sisa '}
                        {money(Math.abs(b.budget - b.actual))}
                      </span>
                    </div>
                    <div className="mt-2">
                      <Progress value={b.budget ? b.actual / b.budget : b.actual ? 1 : 0} tone={over ? 'pink' : 'sage'} />
                    </div>
                  </div>
                );
              })}
              {w.other > 0 && (
                <p className="rounded-xl bg-[#fcf1f2] p-3 text-xs text-destructive">
                  Pengeluaran lainnya tanpa anggaran: {money(w.other)}
                </p>
              )}
            </div>
          </Card>
          <Transactions entries={weekEntries} onEdit={edit} title="Transaksi Mingguan" />
        </>
      )}

      {tab === 'personal' && (
        <>
          <div className="grid grid-cols-2 gap-3 max-xl:[&>*:last-child]:col-span-2 xl:grid-cols-3">
            <Stat label="Saldo Dana Pribadi" value={money(t.personal_balance)} icon={<ShoppingBag />} tone="pink" />
            <Stat label="Total Setoran" value={money(t.personal_transfer)} icon={<ArrowDownLeft />} />
            <Stat label="Penggunaan" value={money(t.personal_expense)} icon={<ArrowUpRight />} tone="cream" />
          </div>
          <Card className="p-3 sm:p-4">
            <SectionTitle title="Saldo Pribadi" />
            <div className="report mt-4">
              <table className="table-basic">
                <thead>
                  <tr>
                    {personalColumns.map((label) => (
                      <th key={label} scope="col">{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {f.months.map((m) => (
                    <tr key={m.month}>
                      <td data-label={personalColumns[0]} className="font-semibold">{m.label}</td>
                      {[m.personal_start, m.personal_transfer, m.skincare, m.makeup, m.clothes, m.personal_other, m.personal_balance].map((x, i) => (
                        <td
                          data-label={personalColumns[i + 1]}
                          key={i}
                          className={cn('numeric', i === 6 && 'font-semibold', x < 0 && 'text-destructive')}
                        >
                          {money(x)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Transactions entries={personalEntries} onEdit={edit} />
        </>
      )}

      {(isGoldView || tab === 'reserve') && (
        <>
          {isGoldView ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Saldo Tabungan Emas" value={money(t.gold_balance)} icon={<Coins />} tone="cream" />
                <Stat label="Target Emas" value={percent(t.gold_progress)} hint={money(t.gold_target)} icon={<Coins />} tone="pink" />
              </div>
              <Card className="p-3 sm:p-4">
                <div className="flex items-center justify-between gap-3 text-sm font-semibold">
                  <span>Pencapaian target emas</span>
                  <span>{percent(t.gold_progress)}</span>
                </div>
                <div className="mt-3">
                  <Progress value={t.gold_progress} tone="pink" />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Sisa target: {money(t.gold_remaining)}</p>
              </Card>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 max-xl:[&>*:last-child]:col-span-2 xl:grid-cols-3">
                <Stat label="Saldo Cadangan" value={money(t.reserve_balance)} icon={<Shield />} />
                <Stat label="Total Setoran" value={money(t.reserve_transfer)} icon={<ArrowDownLeft />} />
                <Stat label="Penggunaan" value={money(t.reserve_use)} icon={<ArrowUpRight />} tone="cream" />
              </div>
            </>
          )}
          <Card className="p-3 sm:p-4">
            <SectionTitle title={fundTitle} />
            <div className="report weekly-report mt-4">
              <table className="table-basic">
                <thead className="sticky top-0">
                  <tr>
                    {fundColumns.map((label) => (
                      <th key={label} scope="col">{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {f.weeks.map((x) => (
                    <tr key={x.start}>
                      <td data-label={fundColumns[0]}>{x.week}</td>
                      <td data-label={fundColumns[1]}>{dateLabel(x.start)}</td>
                      {(isGoldView ? [x.gold_transfer, x.gold_balance] : [x.reserve_transfer, x.reserve_use, x.reserve_balance]).map((v, i) => (
                        <td
                          data-label={fundColumns[i + 2]}
                          key={i}
                          className={cn('numeric', v < 0 && 'text-destructive')}
                        >
                          {money(v)}
                        </td>
                      ))}
                      {isGoldView && <td data-label={goldColumns[4]}>{percent(x.gold_progress)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Transactions entries={fundEntries} onEdit={edit} title={`Riwayat ${fundTitle}`} />
        </>
      )}

      {tab === 'recap' && (
        <>
          <ReportPeriod value={reportPeriod} onChange={setReportPeriod} />
          {reportPeriod === 'annual' ? <>
          {topStats}
          <Card className="p-3 sm:p-4">
            <SectionTitle title={`Rekap Tahunan ${p.year}`} />
            <p className="mt-2 text-sm text-muted-foreground">Saldo awal {money(t.opening_balance)} · Saldo akhir {money(t.total_balance)}</p>
            <div className="report mt-4">
              <table className="table-basic">
                <thead>
                  <tr>
                    {summaryColumns.map((label) => (
                      <th key={label} scope="col">{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {f.months.map((m) => (
                    <tr key={m.month}>
                      <td data-label={summaryColumns[0]}>
                        <button className="font-semibold text-primary hover:underline" onClick={() => { setEvaluation(m.month); setReportPeriod('monthly'); }}>{m.label}</button>
                      </td>
                      {[m.income, m.expense, m.personal_transfer, m.gold_transfer, m.reserve_transfer, m.cash, m.total_balance].map((v, i) => (
                        <td
                          data-label={summaryColumns[i + 1]}
                          className={cn('numeric', v < 0 && 'text-destructive')}
                          key={i}
                        >
                          {money(v)}
                        </td>
                      ))}
                      <td data-label={summaryColumns[8]}>
                        <button
                          className="font-semibold text-primary hover:underline"
                          onClick={() => { setEvaluation(m.month); setReportPeriod('monthly'); }}
                        >
                          {p.reflections.some((r) => r.kind === 'finance' && r.period === m.month && r.answers[0])
                            ? 'Edit evaluasi'
                            : 'Tulis evaluasi'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          </> : <>
            <SelectField
              label="Bulan rekap"
              className="h-10 text-sm"
              value={String(evaluation)}
              onChange={(v) => setEvaluation(Number(v))}
              options={months.map((m, i) => ({ value: String(i + 1), label: m }))}
            />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Saldo Awal" value={money(selectedMonth.opening_balance)} icon={<Landmark />} />
            <Stat label="Pemasukan" value={money(selectedMonth.income)} icon={<ArrowDownLeft />} />
            <Stat label="Pengeluaran" value={money(selectedMonth.expense)} icon={<ArrowUpRight />} tone="pink" />
            <Stat label="Saldo Akhir" value={money(selectedMonth.total_balance)} icon={<Landmark />} tone="lavender" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="p-3 sm:p-4">
              <SectionTitle title="Pengeluaran per Kategori" />
              <dl className="mt-3 space-y-2 text-sm">
                {[
                  ['Bensin', selectedMonth.fuel], ['Makan siang', selectedMonth.lunch], ['Jajan dan camilan', selectedMonth.snack],
                  ['Pengeluaran umum lainnya', selectedMonth.other], ['Skincare', selectedMonth.skincare],
                  ['Makeup', selectedMonth.makeup], ['Pakaian', selectedMonth.clothes],
                  ['Pengeluaran pribadi lainnya', selectedMonth.personal_other], ['Penggunaan cadangan', selectedMonth.reserve_use],
                ].map(([label, amount]) => <div key={label} className="flex justify-between gap-2"><dt>{label}</dt><dd className="numeric font-semibold">{money(Number(amount))}</dd></div>)}
              </dl>
            </Card>
            <Card className="p-3 sm:p-4">
              <SectionTitle title="Setoran Dana" />
              <dl className="mt-3 space-y-2 text-sm">
                {[
                  ['Dana Pribadi', selectedMonth.personal_transfer], ['Tabungan Emas', selectedMonth.gold_transfer],
                  ['Dana Cadangan', selectedMonth.reserve_transfer],
                ].map(([label, amount]) => <div key={label} className="flex justify-between gap-2"><dt>{label}</dt><dd className="numeric font-semibold">{money(Number(amount))}</dd></div>)}
              </dl>
            </Card>
          </div>
          <ReflectionEditor
            key={`finance-${p.year}-${evaluation}`}
            kind="finance"
            year={p.year}
            period={evaluation}
            title={`Evaluasi ${months[evaluation - 1]} ${p.year}`}
            questions={[`Bulan ${months[evaluation - 1]} — Apa yang berjalan baik? Pengeluaran apa yang ingin saya evaluasi untuk bulan berikutnya?`]}
            existing={p.reflections.find((r) => r.kind === 'finance' && r.period === evaluation)}
          />
          </>}
        </>
      )}

      {draft && <LedgerDialog key={draft.entry?.id ?? draft.kind + draft.date} draft={draft} onClose={() => setDraft(null)} />}
    </AppLayout>
  );
}
