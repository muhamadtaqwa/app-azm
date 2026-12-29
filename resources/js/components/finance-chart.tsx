import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { money } from '@/lib/utils';

export type FinanceChartDatum = {
  month: string;
  Pemasukan: number;
  Pengeluaran: number;
};

export default function FinanceChart({ data }: { data: FinanceChartDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e4e9df" />
        <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis
          tickFormatter={(value) => (value >= 1000000 ? `${(value / 1000000).toFixed(1)}jt` : `${value / 1000}rb`)}
          tick={{ fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip formatter={(value) => money(Number(value))} />
        <Legend />
        <Bar dataKey="Pemasukan" fill="#8baa8e" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Pengeluaran" fill="#d6a5ae" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
