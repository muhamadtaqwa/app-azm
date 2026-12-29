export type Settings={daily_pages:number;mushaf_pages:number;haid_days:number;haid_quran_excluded:boolean;weekly_allowance:number;budget_fuel:number;budget_lunch:number;budget_snack:number;budget_personal:number;budget_gold:number;budget_reserve:number;gold_target:number};
export type Status='draft'|'done'|'haid'|'pause';
export type WorshipEntry={id?:number;date:string;night:boolean;duha:boolean;ratib:boolean;skip_ratib:boolean;pages:number|null;status:Status;note:string|null};
export type Plant={emoji:string;name:string;stage:number};
export type SpiritualCounts={night:number;duha:number;ratib:number;qmet:number;pages:number;done:number;eligible:number;plan:number;logged:number;haid:number;pause:number;qdays:number;consistency:number|null;progress:number};
export type SpiritualMonth=SpiritualCounts & {month:number;label:string;days:number;plant:Plant};
export type Spiritual={months:SpiritualMonth[];totals:SpiritualCounts;today:string;today_counts:Pick<SpiritualCounts,'done'|'eligible'>};
export type Tilawah={cycle:number;pages:number;target:number;completed:number;completed_in_year:number;first:number;second:number;remaining:number;days_remaining:number};
export type WorshipTarget=Pick<Settings,'daily_pages'|'haid_quran_excluded'>;
export type Kind='income'|'expense'|'personal_transfer'|'gold_transfer'|'reserve_transfer'|'personal_expense'|'reserve_use';
export type LedgerEntry={id:number;date:string;kind:Kind;category:string;amount:number;detail:string|null;note:string|null};
export type FinanceCounts={income:number;general:number;personal_expense:number;reserve_use:number;personal_transfer:number;gold_transfer:number;reserve_transfer:number;fuel:number;lunch:number;snack:number;other:number;skincare:number;makeup:number;clothes:number;personal_other:number;expense:number};
export type FinanceMonth=FinanceCounts&{month:number;label:string;cash:number;personal_start:number;personal_balance:number;gold_balance:number;reserve_balance:number;opening_balance:number;total_balance:number};
export type FinanceWeek=FinanceCounts&{week:number;start:string;end:string;gold_balance:number;reserve_balance:number;gold_progress:number;budget:Pick<Settings,Extract<keyof Settings,`budget_${string}`|'weekly_allowance'>>};
export type FinanceData={months:FinanceMonth[];weeks:FinanceWeek[];totals:FinanceCounts&{cash:number;personal_balance:number;gold_balance:number;reserve_balance:number;opening_balance:number;total_balance:number;gold_target:number;gold_progress:number;gold_remaining:number;weekly_allowance:number;budget_total:number}};
export type Reflection={kind:'monthly'|'annual'|'finance';period:number;answers:(string|null)[]};
export type HomeProps = {
  goldTarget: number;
  worship: Pick<WorshipEntry, 'date' | 'status'>[];
  spiritual: Spiritual;
  finance: {
    todayExpense: number;
    totals: Pick<FinanceData['totals'], 'cash' | 'gold_balance' | 'gold_progress'>;
  };
};
export type SpiritualPageProps = {
  year: number;
  years: number[];
  settings: WorshipTarget;
  targets: Record<string, WorshipTarget>;
  tilawah: Tilawah;
  worship: WorshipEntry[];
  reflections: Reflection[];
  spiritual: Spiritual;
  initialTab: string;
  initialMonth: number;
};
export type FinancePageProps = {
  year: number;
  years: number[];
  ledger: LedgerEntry[];
  reflections: Reflection[];
  finance: FinanceData;
  today: string;
  initialTab: string;
  initialMonth: number;
  initialWeek: string | null;
};
export type SharedProps={auth:{user:{id:number;name:string;email:string}|null};flash:{success?:string};[key:string]:unknown};
