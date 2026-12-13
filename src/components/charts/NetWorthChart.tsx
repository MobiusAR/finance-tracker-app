'use client';

import { NetWorthBreakdown } from '@/lib/supabase/types';
import { CompositionChart, type Slice } from './CompositionChart';

interface NetWorthChartProps {
  data: NetWorthBreakdown[];
  selected?: string | null;
  onCategoryClick?: (category: string | null) => void;
}

/** Shade repeated type colours so two categories of one type stay distinguishable. */
export function toSlices(data: NetWorthBreakdown[]): Slice[] {
  const seen: Record<string, number> = {};
  return data.map((d) => {
    const n = (seen[d.color] = (seen[d.color] ?? -1) + 1);
    const color = n === 0 ? d.color : `color-mix(in oklab, ${d.color} ${Math.max(45, 100 - n * 22)}%, var(--background))`;
    return { key: d.category, label: d.category, value: d.value, color };
  });
}

/** What you own (CPF included), by category. */
export function NetWorthChart({ data, selected, onCategoryClick }: NetWorthChartProps) {
  return (
    <CompositionChart
      slices={toSlices(data.filter((d) => d.type !== 'liability'))}
      totalLabel="Assets"
      selected={selected}
      onSelect={onCategoryClick}
      emptyText="No assets yet. Add one on the Assets page."
    />
  );
}
