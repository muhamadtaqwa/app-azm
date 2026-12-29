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

export default function SpiritualChart({ data }: { data: SpiritualChartDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6ebe2" />
        <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip formatter={(value) => `${value}%`} />
        <Legend />
        <Line type="monotone" dataKey="Konsistensi" stroke="#4e7c5b" strokeWidth={2.5} connectNulls={false} />
        <Line type="monotone" dataKey="Progres" stroke="#b49bc9" strokeWidth={2.5} />
      </LineChart>
    </ResponsiveContainer>
  );
}
