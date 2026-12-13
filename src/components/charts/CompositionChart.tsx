'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCompact, formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ChartDataTable, ChartTooltipCard } from './ChartTooltip';

export interface Slice {
  key: string;
  label: string;
  value: number;
  color: string;
}

interface CompositionChartProps {
  slices: Slice[];
  totalLabel: string;
  selected?: string | null;
  onSelect?: (key: string | null) => void;
  size?: number;
  emptyText?: string;
}

/**
 * Donut with the total in the centre and a direct legend (share and value),
 * so nothing needs a hover to read. Legend rows are buttons when selectable.
 */
export function CompositionChart({ slices, totalLabel, selected, onSelect, size = 200, emptyText = 'Nothing to show yet' }: CompositionChartProps) {
  const data = slices.filter((s) => s.value > 0).sort((a, b) => b.value - a.value);
  const total = data.reduce((s, d) => s + d.value, 0);
  if (data.length === 0) {
    return <div className="flex h-40 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">{emptyText}</div>;
  }

  return (
    <div className="@container">
    <div className="flex flex-col items-center gap-5 @[30rem]:flex-row @[30rem]:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              innerRadius="68%"
              outerRadius="100%"
              paddingAngle={data.length > 1 ? 1.5 : 0}
              cornerRadius={4}
              stroke="none"
              isAnimationActive={false}
              onClick={(d: { key?: string }) => onSelect?.(d.key === selected ? null : d.key ?? null)}
            >
              {data.map((d) => (
                <Cell
                  key={d.key}
                  fill={d.color}
                  opacity={selected && selected !== d.key ? 0.35 : 1}
                  style={{ cursor: onSelect ? 'pointer' : 'default', outline: 'none' }}
                />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as Slice;
                return <ChartTooltipCard rows={[{ label: d.label, value: formatCurrency(d.value, 'SGD', 0), color: d.color }]} />;
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">{totalLabel}</span>
          <span className="font-display tabular text-[22px] leading-tight font-semibold">{formatCompact(total)}</span>
        </div>
      </div>

      <ul className="w-full min-w-0 flex-1 space-y-1">
        {data.map((d) => {
          const pct = total ? (d.value / total) * 100 : 0;
          const active = selected === d.key;
          const Row = onSelect ? 'button' : 'div';
          return (
            <li key={d.key}>
              <Row
                {...(onSelect ? { type: 'button' as const, onClick: () => onSelect(active ? null : d.key), 'aria-pressed': active } : {})}
                className={cn(
                  'flex min-h-11 w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors',
                  onSelect && 'hover:bg-muted/70',
                  active && 'bg-muted',
                  selected && !active && 'opacity-60'
                )}
              >
                <span className="size-3 shrink-0 rounded-[4px]" style={{ background: d.color }} />
                <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{d.label}</span>
                <span className="tabular w-12 shrink-0 text-right text-[13px] text-muted-foreground">{pct.toFixed(pct < 10 ? 1 : 0)}%</span>
                <span className="tabular min-w-16 shrink-0 text-right text-[14px] font-semibold">{formatCompact(d.value)}</span>
              </Row>
            </li>
          );
        })}
      </ul>
      </div>
      <ChartDataTable caption={totalLabel} headers={['Category', 'Value', 'Share']} rows={data.map((d) => [d.label, formatCurrency(d.value, 'SGD', 0), `${total ? ((d.value / total) * 100).toFixed(1) : 0}%`])} />
    </div>
  );
}
