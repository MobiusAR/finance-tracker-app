'use client';

import { SpendingSummary } from '@/lib/supabase/types';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';

interface SpendingChartProps {
  data: SpendingSummary[];
  /** Monthly budget per category name; draws a tick on the bar. */
  budgets?: Record<string, number | null | undefined>;
  /** Show at most this many rows, the rest folded into "Other". */
  limit?: number;
  compact?: boolean;
}

/**
 * Spending by category as labelled bars: name, amount at the end, a budget
 * tick where one is set. Plain HTML, so it is readable by screen readers and
 * costs no chart library.
 */
export function SpendingChart({ data, budgets, limit, compact }: SpendingChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
        No spending yet this month
      </div>
    );
  }

  let rows = [...data].sort((a, b) => b.total - a.total);
  if (limit && rows.length > limit) {
    const rest = rows.slice(limit - 1);
    rows = [
      ...rows.slice(0, limit - 1),
      { category: `Other (${rest.length})`, color: 'var(--muted-foreground)', total: rest.reduce((s, r) => s + r.total, 0), count: rest.reduce((s, r) => s + r.count, 0) },
    ];
  }
  const scaleMax = Math.max(...rows.map((r) => Math.max(r.total, Number(budgets?.[r.category] ?? 0))), 1);

  return (
    <ul className={cn('space-y-3', compact && 'space-y-2.5')} aria-label="Spending by category">
      {rows.map((r) => {
        const budget = Number(budgets?.[r.category] ?? 0) || null;
        const over = budget !== null && r.total > budget;
        const pct = (r.total / scaleMax) * 100;
        return (
          <li key={r.category}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[14px]">
              <span className="flex min-w-0 items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: r.color }} />
                <span className="truncate font-medium">{r.category}</span>
                {!compact && <span className="shrink-0 text-[13px] text-muted-foreground">{r.count}×</span>}
              </span>
              <span className="tabular shrink-0">
                <span className={cn('font-semibold', over && 'text-negative')}>{formatCurrency(r.total, 'SGD', 0)}</span>
                {budget !== null && <span className="text-[13px] text-muted-foreground"> / {formatCurrency(budget, 'SGD', 0)}</span>}
              </span>
            </div>
            <div className="relative h-2.5 rounded-full bg-muted">
              <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(pct, 1.5)}%`, background: r.color }} />
              {budget !== null && (
                <span
                  aria-hidden
                  title={`Budget ${formatCurrency(budget, 'SGD', 0)}`}
                  className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-foreground/70"
                  style={{ left: `calc(${(budget / scaleMax) * 100}% - 1px)` }}
                />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
