'use client';

import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { MonthlySpendingTrend } from '@/hooks/useTransactions';
import { formatCompact, formatCurrency } from '@/lib/format';
import { CHART, DATA } from '@/lib/colors';
import { ChartDataTable, ChartTooltipCard } from './ChartTooltip';

interface MonthlySpendingTrendChartProps {
  data: MonthlySpendingTrend[];
  budget?: number;
  height?: number;
  /** yyyy-MM of the month to highlight (defaults to the latest). */
  highlight?: string;
}

/** Twelve months of spending; the selected month is solid, the rest muted, budget as a dashed line. */
export function MonthlySpendingTrendChart({ data, budget, height = 220, highlight }: MonthlySpendingTrendChartProps) {
  if (data.length === 0 || data.every((d) => d.total === 0)) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground" style={{ height }}>
        No spending recorded yet
      </div>
    );
  }
  const hi = highlight ?? data[data.length - 1]?.month;
  const avg = data.filter((d) => d.total > 0).reduce((s, d, _, a) => s + d.total / a.length, 0);

  return (
    <>
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 12, right: 8, left: 0, bottom: 0 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke={CHART.grid} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: CHART.axis, fontSize: CHART.font }} tickFormatter={(l: string) => l.split(' ')[0]} interval="preserveStartEnd" minTickGap={8} />
            <YAxis tickFormatter={(v) => formatCompact(v)} tickLine={false} axisLine={false} width={52} tick={{ fill: CHART.axis, fontSize: CHART.font }} tickCount={4} />
            <Tooltip
              cursor={{ fill: 'var(--foreground)', fillOpacity: 0.05, radius: 6 } as object}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as MonthlySpendingTrend;
                return (
                  <ChartTooltipCard
                    title={d.label}
                    rows={[
                      { label: 'Spent', value: formatCurrency(d.total, 'SGD', 0), color: DATA.terracotta },
                      { label: 'Transactions', value: String(d.count), muted: true },
                      ...(budget ? [{ label: 'Budget', value: formatCurrency(budget, 'SGD', 0), muted: true }] : []),
                    ]}
                  />
                );
              }}
            />
            {budget && budget > 0 ? (
              <ReferenceLine
                y={budget}
                stroke="var(--foreground)"
                strokeOpacity={0.55}
                strokeDasharray="5 4"
                label={{ value: `Budget ${formatCompact(budget)}`, position: 'insideTopRight', fontSize: 12, fill: 'var(--muted-foreground)' }}
              />
            ) : null}
            <Bar dataKey="total" radius={[6, 6, 2, 2]} isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.month} fill={DATA.terracotta} fillOpacity={d.month === hi ? 1 : 0.38} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartDataTable
        caption={`Monthly spending, last ${data.length} months. Average ${formatCurrency(avg, 'SGD', 0)}.`}
        headers={['Month', 'Spent', 'Transactions']}
        rows={data.map((d) => [d.label, formatCurrency(d.total, 'SGD', 0), d.count])}
      />
    </>
  );
}
