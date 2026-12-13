'use client';

import { SourceBreakdown } from '@/lib/supabase/types';
import { formatCurrency } from '@/lib/format';

interface SourceBreakdownChartProps {
  data: SourceBreakdown[];
  category: string;
  color?: string;
}

/** Where one category's money sits, by platform, as ranked bars. */
export function SourceBreakdownChart({ data, category, color = 'var(--data-1)' }: SourceBreakdownChartProps) {
  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground">No sources recorded for {category}.</p>;
  }
  const rows = [...data].sort((a, b) => b.value - a.value);
  const total = rows.reduce((s, r) => s + r.value, 0);
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-3" aria-label={`${category} by source`}>
      {rows.map((r) => (
        <li key={r.source}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[14px]">
            <span className="min-w-0 truncate font-medium">
              {r.source}
              <span className="ml-2 text-[13px] font-normal text-muted-foreground">
                {r.assets.length} {r.assets.length === 1 ? 'holding' : 'holdings'}
              </span>
            </span>
            <span className="tabular shrink-0">
              <span className="font-semibold">{formatCurrency(r.value, 'SGD', 0)}</span>
              <span className="ml-2 text-[13px] text-muted-foreground">{total ? Math.round((r.value / total) * 100) : 0}%</span>
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted">
            <div className="h-full rounded-full" style={{ width: `${Math.max((r.value / max) * 100, 1.5)}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
