import { useForm } from '@inertiajs/react';
import { Save, Sprout, Wallet } from 'lucide-react';
import AppLayout from '@/layouts/AppLayout';
import { Heading, Notice, SectionTitle } from '@/components/common';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { Checkbox } from '@/components/ui/checkbox';
import { cn, money, num } from '@/lib/utils';
import type { Settings } from '@/lib/types';

type NumberSettingKey = Exclude<keyof Settings, 'haid_quran_excluded'>;
type SettingsDraft = Record<NumberSettingKey, number | ''> & { haid_quran_excluded: boolean };

const budgetKeys: ReadonlyArray<[NumberSettingKey, string]> = [
  ['budget_fuel', 'Bensin'],
  ['budget_lunch', 'Makan siang'],
  ['budget_snack', 'Jajan dan camilan'],
  ['budget_personal', 'Dana kebutuhan pribadi'],
  ['budget_gold', 'Tabungan emas'],
  ['budget_reserve', 'Dana cadangan'],
];

export default function SettingsPage({ settings }: { settings: Settings }) {
  const f = useForm<SettingsDraft>({ ...settings });
  const asNum = (key: NumberSettingKey) => (f.data[key] === '' ? 0 : Number(f.data[key]));
  const total = budgetKeys.reduce((sum, [key]) => sum + asNum(key), 0);
  const allowanceRemaining = asNum('weekly_allowance') - total;
  const effective = Math.max(0, 365 - asNum('haid_days') * 12);
  const required = Math.ceil((2 * asNum('mushaf_pages')) / Math.max(1, asNum('daily_pages')));

  const numberField = (key: NumberSettingKey, label: string, min: number, max: number) => (
    <Field key={key} label={label} htmlFor={key} error={f.errors[key]}>
      <Input
        id={key}
        type="number"
        min={min}
        max={max}
        required
        step={1}
        value={f.data[key]}
        onChange={(e) => f.setData(key, e.target.value === '' ? '' : Number(e.target.value))}
      />
    </Field>
  );

  return (
    <AppLayout title="Pengaturan">
      <Heading title="Pengaturan Pribadi" />
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          f.transform((data) => ({
            daily_pages: Number(data.daily_pages),
            mushaf_pages: Number(data.mushaf_pages),
            haid_days: Number(data.haid_days),
            haid_quran_excluded: data.haid_quran_excluded,
            weekly_allowance: Number(data.weekly_allowance),
            budget_fuel: Number(data.budget_fuel),
            budget_lunch: Number(data.budget_lunch),
            budget_snack: Number(data.budget_snack),
            budget_personal: Number(data.budget_personal),
            budget_gold: Number(data.budget_gold),
            budget_reserve: Number(data.budget_reserve),
            gold_target: Number(data.gold_target),
          }));
          f.put('/pengaturan', { preserveScroll: true });
        }}
      >
        <div className="grid gap-4 sm:gap-5 xl:grid-cols-2">
          <Card className="space-y-4 p-3.5 sm:p-5">
            <SectionTitle title="Taman Ibadah" action={<Sprout className="size-5 text-primary" />} />
            <div className="grid gap-4 sm:grid-cols-2">
              {numberField('daily_pages', 'Target halaman/hari', 1, 1000)}
              {numberField('mushaf_pages', 'Halaman per mushaf', 1, 10000)}
              {numberField('haid_days', 'Perkiraan haid/bulan', 0, 28)}
            </div>
            <label className="flex items-start gap-2 rounded-xl bg-[#eee6f5] p-3 text-sm">
              <Checkbox
                checked={f.data.haid_quran_excluded}
                onCheckedChange={(v) => f.setData('haid_quran_excluded', v === true)}
              />
              <span>
                Kecualikan target tilawah saat haid
                <span className="block text-xs text-muted-foreground">
                  Halaman yang dibaca tetap masuk akumulasi khatam.
                </span>
              </span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['Target 2 khatam', 2 * asNum('mushaf_pages')],
                ['Hari efektif', effective],
                ['Hari yang dibutuhkan', required],
                ['Hari cadangan', effective - required],
              ].map(([label, value]) => (
                <div className="rounded-xl bg-muted p-3" key={String(label)}>
                  <div className="text-xs text-muted-foreground">{label}</div>
                  <div className="type-value numeric mt-1">{num(Number(value))}</div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-4 p-3.5 sm:p-5">
            <SectionTitle title="Target Anggaran" action={<Wallet className="size-5 text-primary" />} />
            {numberField('weekly_allowance', 'Rencana uang saku per minggu (Rp)', 0, 1000000000)}
            <div className="grid grid-cols-2 gap-3">
              {budgetKeys.map(([key, label]) => numberField(key, `${label} (Rp)`, 0, 1000000000))}
            </div>
            <div className="rounded-xl bg-muted p-3 text-sm">
              <div className="flex justify-between">
                <span>Total anggaran</span>
                <b className="numeric">{money(total)}</b>
              </div>
              <div className="mt-1 flex justify-between">
                <span>Sisa dari uang saku</span>
                <b className={cn('numeric', allowanceRemaining < 0 && 'text-destructive')}>
                  {money(allowanceRemaining)}
                </b>
              </div>
            </div>
            {numberField('gold_target', 'Target tabungan emas tahunan (Rp)', 1, 1000000000)}
            <p className="text-xs text-muted-foreground">
              Ubah target sesuai nominal target atau harga satu gram emas yang kamu gunakan. Aplikasi tidak mengambil harga emas otomatis.
            </p>
          </Card>
        </div>

        <Notice>
          Perubahan target ibadah dan anggaran diterapkan pada rekap yang telah tercatat. Data transaksi aktual tidak berubah.
        </Notice>
        <Button size="lg" disabled={f.processing}>
          <Save />
          {f.processing ? 'Menyimpan…' : 'Simpan pengaturan'}
        </Button>
      </form>
    </AppLayout>
  );
}
