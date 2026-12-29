import { Button } from '@/components/ui/button';

export type ReportPeriodValue = 'monthly' | 'annual';

export function ReportPeriod({ value, onChange }: { value: ReportPeriodValue; onChange: (value: ReportPeriodValue) => void }) {
  return (
    <div role="group" aria-label="Periode rekap" className="grid grid-cols-2 gap-2">
      <Button aria-pressed={value === 'monthly'} variant={value === 'monthly' ? 'default' : 'outline'} onClick={() => onChange('monthly')}>
        Bulanan
      </Button>
      <Button aria-pressed={value === 'annual'} variant={value === 'annual' ? 'default' : 'outline'} onClick={() => onChange('annual')}>
        Tahunan
      </Button>
    </div>
  );
}
