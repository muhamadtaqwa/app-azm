import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export type SpiritualChartDatum = {
  month: string;
  Konsistensi: number | null;
  Progres: number;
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

export default function SpiritualChart({ data }: { data: SpiritualChartDatum[] }) {
  const narrow = useNarrowViewport();

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: narrow ? 4 : 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6ebe2" />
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
          width={narrow ? 34 : 38}
          domain={[0, 100]}
          unit="%"
          tick={{ fontSize: narrow ? 10 : 11 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip formatter={(value) => `${value}%`} />
        <Legend wrapperStyle={{ fontSize: 12, paddingTop: narrow ? 2 : 6 }} />
        <Line type="monotone" dataKey="Konsistensi" stroke="#4e7c5b" strokeWidth={2.5} connectNulls={false} />
        <Line type="monotone" dataKey="Progres" stroke="#b49bc9" strokeWidth={2.5} />
      </LineChart>
    </ResponsiveContainer>
  );
}
