import { useEffect, useState } from 'react';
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

function useNarrowViewport(): boolean {
  const [narrow, setNarrow] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => setNarrow(e.matches);
    setNarrow(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return narrow;
}

export default function FinanceChart({ data }: { data: FinanceChartDatum[] }) {
  const narrow = useNarrowViewport();

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 6, left: 0, bottom: narrow ? 4 : 0 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#e4e9df" />
        <XAxis
          dataKey="month"
          tickFormatter={(value) => String(value).slice(0, 3)}
          interval={0}
          angle={narrow ? -40 : 0}
          textAnchor={narrow ? 'end' : 'middle'}
          height={narrow ? 34 : 26}
          tick={{ fontSize: narrow ? 10 : 11, dy: narrow ? 2 : 0 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          width={narrow ? 36 : 42}
          tickFormatter={(value) => {
            if (value === 0) return '0';
            return value >= 1000000 ? `${(value / 1000000).toFixed(1)}jt` : `${value / 1000}rb`;
          }}
          tick={{ fontSize: narrow ? 10 : 11 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip formatter={(value) => money(Number(value))} />
        <Legend wrapperStyle={{ fontSize: 12, paddingTop: narrow ? 2 : 6 }} />
        <Bar dataKey="Pemasukan" fill="#8baa8e" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Pengeluaran" fill="#d6a5ae" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
