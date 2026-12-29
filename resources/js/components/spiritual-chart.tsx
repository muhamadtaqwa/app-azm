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
import { percent } from '@/lib/utils';

export type SpiritualChartDatum = {
  month: string;
  Konsistensi: number | null;
  Progres: number;
};

export default function SpiritualChart({ data }: { data: SpiritualChartDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6ebe2" />
        <XAxis
          dataKey="month"
          interval={0}
          height={26}
          tickMargin={8}
          tickFormatter={(month: string) => month.slice(0, 3)}
          tick={{ fontSize: 9, fill: '#65756b' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          width={34}
          domain={[0, 100]}
          ticks={[0, 25, 50, 75, 100]}
          unit="%"
          tickMargin={4}
          tick={{ fontSize: 10, fill: '#65756b' }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          formatter={(value) => percent(Number(value) / 100)}
          contentStyle={{ borderRadius: 12, borderColor: '#e3e8de', fontSize: 12 }}
        />
        <Legend iconSize={16} wrapperStyle={{ fontSize: 12 }} />
        <Line
          type="monotone"
          dataKey="Konsistensi"
          stroke="#4e7c5b"
          strokeWidth={3}
          dot={{ r: 2.5, fill: '#4e7c5b', strokeWidth: 0 }}
          activeDot={{ r: 4 }}
          legendType="plainline"
          connectNulls={false}
        />
        <Line
          type="monotone"
          dataKey="Progres"
          stroke="#9674b1"
          strokeWidth={2}
          strokeDasharray="5 4"
          dot={false}
          activeDot={{ r: 4 }}
          legendType="plainline"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
