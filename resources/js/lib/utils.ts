import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export const cn=(...inputs:ClassValue[])=>twMerge(clsx(inputs));
export const months=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
export const money=(n:number)=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
export const num=(n:number)=>new Intl.NumberFormat('id-ID').format(n);
export const percent=(n:number|null)=>n===null?'—':new Intl.NumberFormat('id-ID',{style:'percent',maximumFractionDigits:1}).format(n);
export const dateLabel=(date:string)=>new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date.slice(0,10)+'T00:00:00Z'));
export const dayLabel=(date:string)=>new Intl.DateTimeFormat('id-ID',{weekday:'long',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
export const plannerDate = (year: number, month: number, day: number) =>
  [String(year).padStart(4, '0'), String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
export function calendarMonth(year: number, month: number) {
  if (month === 0) return { year: year - 1, month: 12 };
  if (month === 13) return { year: year + 1, month: 1 };
  return { year, month };
}
export function weekStart(date: string) {
  const day = new Date(date.slice(0, 10) + 'T00:00:00Z');
  day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7);
  return day.toISOString().slice(0, 10);
}
export const statuses={draft:'Belum dicatat',done:'Normal',haid:'Haid',pause:'Jeda'} as const;
export const categories={income:{allowance:'Uang saku',extra:'Pemasukan tambahan'},expense:{fuel:'Bensin',lunch:'Makan siang',snack:'Jajan dan camilan',other:'Lainnya'},personal_transfer:{personal:'Dana kebutuhan pribadi'},gold_transfer:{gold:'Tabungan emas'},reserve_transfer:{reserve:'Dana cadangan'},personal_expense:{skincare:'Skincare',makeup:'Makeup',clothes:'Pakaian',other:'Lainnya'},reserve_use:{reserve:'Penggunaan cadangan'}} as const;
export const kinds={income:'Pemasukan',expense:'Pengeluaran konsumsi',personal_transfer:'Setoran dana pribadi',gold_transfer:'Setoran emas',reserve_transfer:'Setoran cadangan',personal_expense:'Pengeluaran dana pribadi',reserve_use:'Penggunaan cadangan'} as const;
export const catLabel=(k: keyof typeof categories,c:string)=>(categories[k] as Record<string,string>)[c]??c;
