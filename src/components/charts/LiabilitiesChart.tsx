'use client';

import { NetWorthBreakdown } from '@/lib/supabase/types';
import { CompositionChart } from './CompositionChart';
import { toSlices } from './NetWorthChart';

interface LiabilitiesChartProps {
  data: NetWorthBreakdown[];
  selected?: string | null;
  onCategoryClick?: (category: string | null) => void;
}

/** What you owe, by category. */
export function LiabilitiesChart({ data, selected, onCategoryClick }: LiabilitiesChartProps) {
  return (
    <CompositionChart
      slices={toSlices(data.filter((d) => d.type === 'liability'))}
      totalLabel="Debts"
      selected={selected}
      onSelect={onCategoryClick}
      emptyText="No debts recorded."
    />
  );
}
