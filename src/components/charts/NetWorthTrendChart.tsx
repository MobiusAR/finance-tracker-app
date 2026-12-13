'use client';

import { useId, useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, Line, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { format, parseISO } from 'date-fns';
import { NetWorthHistoryEntry } from '@/hooks/useNetWorthHistory';
import { formatCompact, formatCurrency } from '@/lib/format';
import { CHART, TREND_COLORS } from '@/lib/colors';
import { cn } from '@/lib/utils';
import { ChartDataTable, ChartTooltipCard } from './ChartTooltip';

interface NetWorthTrendChartProps {
  data: NetWorthHistoryEntry[];
  height?: number;
  /** Show the assets / debts toggle. */
  allowBreakdown?: boolean;
}

type Row = { date: string; label: string; netWorth: number; assets: number; liabilities: number };

/** Net worth as one area on an auto-scaled axis, with an optional assets and debts overlay. */
export function NetWorthTrendChart({ data, height = 280, allowBreakdown = true }: NetWorthTrendChartProps) {
  const gid = useId().replace(/:/g, '');
  const [showBreakdown, setShowBreakdown] = useState(false);

  const rows: Row[] = useMemo(
    () =>
      data.map((d) => ({
        date: d.snapshot_date,
        label: format(parseISO(d.snapshot_date), 'MMM yy'),
        netWorth: Number(d.net_worth),
        assets: Number(d.total_assets),
        liabilities: Number(d.total_liabilities),
      })),
    [data]
  );

  if (rows.length < 2) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-dashed text-center text-sm text-muted-foreground" style={{ height }}>
        <p className="max-w-64">The trend appears after two monthly snapshots. One is taken automatically each day.</p>
      </div>
    );
  }

  const keys = showBreakdown ? ['netWorth', 'assets', 'liabilities'] : ['netWorth'];
  const values = rows.flatMap((r) => keys.map((k) => r[k as keyof Row] as number));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = Math.max((max - min) * 0.12, Math.abs(max) * 0.01, 1);
  const domain: [number, number] = [Math.floor((min - pad) / 1000) * 1000, Math.ceil((max + pad) / 1000) * 1000];
  const last = rows[rows.length - 1];

  return (
    <div className="space-y-3">
      {allowBreakdown && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
          <span className="flex items-center gap-2 font-medium"><span className="h-0.5 w-4 rounded-full" style={{ background: TREND_COLORS.netWorth }} />Net worth</span>
          {showBreakdown && (
            <>
              <span className="flex items-center gap-2 text-muted-foreground"><span className="h-0.5 w-4 rounded-full" style={{ background: TREND_COLORS.assets }} />Assets</span>
              <span className="flex items-center gap-2 text-muted-foreground"><span className="h-0.5 w-4 rounded-full border-t-2 border-dashed" style={{ borderColor: TREND_COLORS.liabilities }} />Debts</span>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowBreakdown((v) => !v)}
            aria-pressed={showBreakdown}
            className={cn('ml-auto min-h-11 rounded-full px-3 font-medium transition-colors', showBreakdown ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground')}
          >
            {showBreakdown ? 'Hide assets and debts' : 'Show assets and debts'}
          </button>
        </div>
      )}
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rows} margin={{ top: 16, right: 56, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`nw-${gid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={TREND_COLORS.netWorth} stopOpacity={0.32} />
                <stop offset="100%" stopColor={TREND_COLORS.netWorth} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={CHART.grid} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: CHART.axis, fontSize: CHART.font }} minTickGap={24} dy={6} />
            <YAxis
              domain={showBreakdown ? ['auto', 'auto'] : domain}
              tickFormatter={(v) => formatCompact(v)}
              tickLine={false}
              axisLine={false}
              width={64}
              tick={{ fill: CHART.axis, fontSize: CHART.font }}
              tickCount={5}
            />
            <Tooltip
              cursor={{ stroke: 'var(--foreground)', strokeOpacity: 0.25, strokeDasharray: '3 3' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const r = payload[0].payload as Row;
                return (
                  <ChartTooltipCard
                    title={format(parseISO(r.date), 'd MMM yyyy')}
                    rows={[
                      { label: 'Net worth', value: formatCurrency(r.netWorth, 'SGD', 0), color: TREND_COLORS.netWorth },
                      { label: 'Assets', value: formatCurrency(r.assets, 'SGD', 0), color: TREND_COLORS.assets, muted: true },
                      { label: 'Debts', value: formatCurrency(r.liabilities, 'SGD', 0), color: TREND_COLORS.liabilities, muted: true },
                    ]}
                  />
                );
              }}
            />
            {showBreakdown && <Line type="monotone" dataKey="assets" stroke={TREND_COLORS.assets} strokeWidth={2} dot={false} isAnimationActive={false} />}
            {showBreakdown && <Line type="monotone" dataKey="liabilities" stroke={TREND_COLORS.liabilities} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />}
            <Area
              type="monotone"
              dataKey="netWorth"
              stroke={TREND_COLORS.netWorth}
              strokeWidth={2.5}
              fill={`url(#nw-${gid})`}
              dot={false}
              activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--card)', fill: TREND_COLORS.netWorth }}
            />
            <ReferenceDot
              x={last.label}
              y={last.netWorth}
              r={4.5}
              fill={TREND_COLORS.netWorth}
              stroke="var(--card)"
              strokeWidth={2}
              label={{ value: formatCompact(last.netWorth), position: 'right', fill: 'var(--foreground)', fontSize: 12, fontWeight: 600, offset: 8 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <ChartDataTable
        caption="Net worth by month"
        headers={['Month', 'Net worth', 'Assets', 'Debts']}
        rows={rows.map((r) => [r.label, formatCurrency(r.netWorth, 'SGD', 0), formatCurrency(r.assets, 'SGD', 0), formatCurrency(r.liabilities, 'SGD', 0)])}
      />
    </div>
  );
}
