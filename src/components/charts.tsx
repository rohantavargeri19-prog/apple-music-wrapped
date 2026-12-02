import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtInt } from '../lib/format'

interface Datum {
  label: string
  minutes: number
}

// SVG presentation attributes don't resolve CSS variables, so the bar colour is a literal (matches --accent).
const ACCENT = '#fa2d55'

const tooltipStyle = {
  background: 'var(--surface-2)',
  border: '1px solid var(--line)',
  borderRadius: 8,
  color: 'var(--text)',
  fontSize: 13,
}

/** A single-series bar chart of minutes. One hue, no legend (the card title names it). */
export function MinutesBars({ data, height = 220, tickInterval = 0 }: { data: Datum[]; height?: number; tickInterval?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data.map((d) => ({ ...d, hours: d.minutes / 60 }))} margin={{ top: 8, right: 4, left: -16, bottom: 0 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} stroke="var(--grid)" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          interval={tickInterval}
          tick={{ fill: 'var(--muted)', fontSize: 12 }}
        />
        <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} allowDecimals={false} tickFormatter={(v) => `${v}h`} />
        <Tooltip
          cursor={{ fill: 'var(--hover)' }}
          contentStyle={tooltipStyle}
          labelStyle={{ color: 'var(--muted)' }}
          formatter={(v) => [`${fmtInt(Number(v) * 60)} min`, 'Listening']}
        />
        <Bar dataKey="hours" fill={ACCENT} radius={[4, 4, 0, 0]} maxBarSize={36} animationDuration={500} />
      </BarChart>
    </ResponsiveContainer>
  )
}
