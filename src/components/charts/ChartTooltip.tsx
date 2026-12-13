import { cn } from '@/lib/utils';

export interface TooltipRow {
  label: string;
  value: string;
  color?: string;
  muted?: boolean;
}

/** One tooltip look for every chart: card surface, swatches, tabular figures. */
export function ChartTooltipCard({ title, rows, className }: { title?: string; rows: TooltipRow[]; className?: string }) {
  return (
    <div className={cn('min-w-40 rounded-xl border border-border/80 bg-popover/95 px-3 py-2.5 text-popover-foreground shadow-xl backdrop-blur-md', className)}>
      {title && <p className="mb-1.5 text-[13px] font-semibold">{title}</p>}
      <div className="space-y-1">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4 text-[13px]">
            <span className="flex items-center gap-2 text-muted-foreground">
              {r.color && <span className="size-2.5 rounded-full" style={{ background: r.color }} />}
              {r.label}
            </span>
            <span className={cn('tabular font-semibold', r.muted && 'font-medium text-muted-foreground')}>{r.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Visually hidden data table so screen readers get the chart's numbers. */
export function ChartDataTable({ caption, headers, rows }: { caption: string; headers: string[]; rows: (string | number)[][] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          {headers.map((h) => (
            <th key={h} scope="col">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
