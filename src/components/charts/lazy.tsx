'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';

// Recharts is the heaviest thing on first load, so every Recharts chart is
// split out and loaded after the page shell paints.
const block = (h: number) => {
  const Loading = () => <Skeleton className="w-full rounded-xl" style={{ height: h }} />;
  return Loading;
};

export const NetWorthTrendChart = dynamic(() => import('./NetWorthTrendChart').then((m) => m.NetWorthTrendChart), {
  ssr: false,
  loading: block(300),
});
export const MonthlySpendingTrendChart = dynamic(
  () => import('./MonthlySpendingTrendChart').then((m) => m.MonthlySpendingTrendChart),
  { ssr: false, loading: block(220) }
);
export const NetWorthChart = dynamic(() => import('./NetWorthChart').then((m) => m.NetWorthChart), {
  ssr: false,
  loading: block(200),
});
export const LiabilitiesChart = dynamic(() => import('./LiabilitiesChart').then((m) => m.LiabilitiesChart), {
  ssr: false,
  loading: block(200),
});
export const Sparkline = dynamic(() => import('./Sparkline').then((m) => m.Sparkline), {
  ssr: false,
  loading: () => <div style={{ height: 72 }} />,
});
