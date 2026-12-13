'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { format, getDaysInMonth, parseISO, subMonths } from 'date-fns';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, CalendarClock, Camera, ChevronRight, Clock, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState, UpdatedAt } from '@/components/ui/states';
import { LiabilitiesChart, NetWorthChart, NetWorthTrendChart, Sparkline } from '@/components/charts/lazy';
import { SpendingChart } from '@/components/charts/SpendingChart';
import { SourceBreakdownChart } from '@/components/charts/SourceBreakdownChart';
import { useNetWorthBreakdown } from '@/hooks/useAssets';
import { useSpendingSummary, useBudgetStatus, useRecurringTransactions } from '@/hooks/useTransactions';
import { useNetWorthHistory } from '@/hooks/useNetWorthHistory';
import { useLatestInsight } from '@/hooks/useInsights';
import { formatCompact, formatCurrency, formatSigned } from '@/lib/format';
import { ASSET_TYPE_COLORS, DATA, catColor } from '@/lib/colors';
import { daysUntil, nextDueDate } from '@/lib/recurring';
import { cn } from '@/lib/utils';

const RANGES = [
  { key: '6M', months: 6, label: '6 months' },
  { key: '1Y', months: 12, label: '12 months' },
  { key: 'All', months: 0, label: 'all time' },
] as const;
type RangeKey = (typeof RANGES)[number]['key'];

export default function Dashboard() {
  const nw = useNetWorthBreakdown();
  const spend = useSpendingSummary(1);
  const budget = useBudgetStatus();
  const hist = useNetWorthHistory();
  const recurring = useRecurringTransactions();
  const { insight } = useLatestInsight();

  const [range, setRange] = useState<RangeKey>('1Y');
  const [assetSel, setAssetSel] = useState<string | null>(null);
  const [debtSel, setDebtSel] = useState<string | null>(null);
  const [snapshotLoading, setSnapshotLoading] = useState(false);

  // ── Net worth over the selected range, ending at the live figure ──
  const rangeInfo = useMemo(() => {
    const months = RANGES.find((r) => r.key === range)!.months;
    const cutoff = months ? format(subMonths(new Date(), months), 'yyyy-MM-dd') : '';
    const points = hist.history.filter((h) => !cutoff || h.snapshot_date >= cutoff);
    const values = points.map((p) => Number(p.net_worth));
    if (nw.hasData) values.push(nw.totalNetWorth);
    const first = points[0];
    const change = first && nw.hasData ? nw.totalNetWorth - Number(first.net_worth) : null;
    const pct = change !== null && first && Number(first.net_worth) !== 0 ? (change / Math.abs(Number(first.net_worth))) * 100 : null;
    return { values, first, change, pct };
  }, [hist.history, nw.hasData, nw.totalNetWorth, range]);

  // ── This month vs budget, with a pace marker ──
  const now = new Date();
  const dayOfMonth = now.getDate();
  const daysInMonth = getDaysInMonth(now);
  const pace = dayOfMonth / daysInMonth;
  const totalBudget = budget.budgetStatus.filter((s) => s.budget !== null).reduce((sum, s) => sum + (s.budget || 0), 0);
  const totalSpent = budget.budgetStatus.reduce((sum, s) => sum + s.spent, 0);
  const expectedByNow = totalBudget * pace;
  const overBudget = budget.budgetStatus.filter((s) => s.isOverBudget);
  const budgetsByName = Object.fromEntries(budget.budgetStatus.map((s) => [s.category.name, s.budget]));

  // ── Needs attention ──
  const dueSoon = recurring.recurringTransactions
    .map((r) => ({ r, due: nextDueDate(r) }))
    .filter((x): x is { r: typeof x.r; due: Date } => !!x.due && daysUntil(x.due) <= 7)
    .sort((a, b) => a.due.getTime() - b.due.getTime());
  const staleDays = nw.valuesUpdatedAt ? daysUntil(new Date(), parseISO(nw.valuesUpdatedAt)) : 0;

  const assetTotalGross = nw.totalAssets + nw.totalCpf;
  const compositionMax = Math.max(assetTotalGross, nw.totalLiabilities, 1);

  const handleTakeSnapshot = async () => {
    try {
      setSnapshotLoading(true);
      await hist.takeSnapshot();
      toast.success(`Saved ${format(now, 'MMMM')}'s snapshot`, { description: 'Saving again this month updates it rather than adding another.' });
      hist.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the snapshot');
    } finally {
      setSnapshotLoading(false);
    }
  };

  const changeUp = (rangeInfo.change ?? 0) >= 0;
  const selectedAssetColor = assetSel ? nw.breakdown.find((b) => b.category === assetSel)?.color : undefined;

  return (
    <div>
      <Header title="Dashboard" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
        {/* ── Hero: net worth ── */}
        <section
          aria-labelledby="nw-label"
          className="paper-grain relative overflow-hidden rounded-3xl bg-ink p-5 text-ink-foreground shadow-[0_24px_48px_-28px_rgba(13,19,31,0.7)] ring-1 ring-white/5 sm:p-7 lg:col-span-8"
        >
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-terracotta/20 blur-3xl" />
          <div className="relative flex flex-wrap items-start justify-between gap-3">
            <p id="nw-label" className="text-[13px] font-semibold tracking-[0.14em] text-ink-foreground/75 uppercase">Net worth</p>
            <div role="group" aria-label="Range" className="flex rounded-full bg-white/[0.08] p-1">
              {RANGES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  aria-pressed={range === r.key}
                  onClick={() => setRange(r.key)}
                  className={cn(
                    'min-h-9 min-w-11 rounded-full px-3 text-[13px] font-semibold transition-colors',
                    range === r.key ? 'bg-ink-foreground text-ink' : 'text-ink-foreground/75 hover:text-ink-foreground'
                  )}
                >
                  {r.key}
                </button>
              ))}
            </div>
          </div>

          {nw.error && !nw.hasData ? (
            <ErrorState
              inverse
              className="relative mt-4"
              title="Couldn't load your net worth"
              message={nw.error}
              onRetry={() => nw.refetch()}
            />
          ) : (
            <div className="relative">
              {nw.loading ? (
                <Skeleton className="mt-3 h-14 w-64 rounded-xl bg-white/10" />
              ) : (
                <p className="font-display tabular mt-2 text-[clamp(2.1rem,9vw,3.6rem)] leading-[1.05] font-semibold tracking-tight">
                  {formatCurrency(nw.totalNetWorth, 'SGD', 0)}
                </p>
              )}
              <div className="mt-2 flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1 text-[14px]">
                {rangeInfo.change !== null && rangeInfo.first ? (
                  <>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold',
                        changeUp ? 'bg-[#9DC2A6]/15 text-[#B5D6BD]' : 'bg-[#E08E8E]/15 text-[#F0B0B0]'
                      )}
                    >
                      {changeUp ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                      {formatSigned(rangeInfo.change)}
                      {rangeInfo.pct !== null && <span className="font-medium opacity-85">({Math.abs(rangeInfo.pct).toFixed(1)}%)</span>}
                    </span>
                    <span className="text-ink-foreground/75">
                      since {format(parseISO(rangeInfo.first.snapshot_date), 'd MMM yyyy')}
                    </span>
                  </>
                ) : (
                  !nw.loading && !hist.loading && <span className="text-ink-foreground/75">Change appears after the first monthly snapshot.</span>
                )}
              </div>

              <div className="-mx-1 mt-3">
                <Sparkline values={rangeInfo.values} color={DATA.terracotta} height={72} />
              </div>

              {/* Assets, CPF and debts as one bar instead of three cards */}
              {nw.hasData && (
                <div className="mt-4 space-y-2.5">
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
                    <span style={{ width: `${(nw.totalAssets / compositionMax) * 100}%`, background: ASSET_TYPE_COLORS.investment }} />
                    <span style={{ width: `${(nw.totalCpf / compositionMax) * 100}%`, background: '#A3B4C8' }} />
                  </div>
                  <div className="flex h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
                    <span style={{ width: `${(nw.totalLiabilities / compositionMax) * 100}%`, background: '#D9878B' }} />
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 pt-1 text-[13px] sm:grid-cols-4">
                    <Stat dot={ASSET_TYPE_COLORS.investment} label="Assets" value={formatCompact(nw.totalAssets)} />
                    <Stat dot="#A3B4C8" label="CPF" value={formatCompact(nw.totalCpf)} />
                    <Stat dot="#D9878B" label="Debts" value={formatCompact(nw.totalLiabilities)} />
                    {nw.totalGain !== 0 && (
                      <Stat label="Investment return" value={formatSigned(nw.totalGain)} tone={nw.totalGain >= 0 ? 'up' : 'down'} />
                    )}
                  </dl>
                </div>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-foreground/70">
                {nw.valuesUpdatedAt && <UpdatedAt at={nw.valuesUpdatedAt} prefix="Values as of" className="text-ink-foreground/70" />}
                {nw.fetching && !nw.loading && <span>Refreshing…</span>}
              </div>
            </div>
          )}
        </section>

        {/* ── This month ── */}
        <Card className="rounded-3xl lg:col-span-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-[15px] font-semibold">{format(now, 'MMMM')} so far</CardTitle>
            <CardDescription className="text-[13px]">Day {dayOfMonth} of {daysInMonth}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {budget.error ? (
              <ErrorState compact title="Couldn't load your budget" message={budget.error} onRetry={() => budget.refetch()} />
            ) : budget.loading ? (
              <Skeleton className="h-28 w-full rounded-xl" />
            ) : (
              <>
                <div>
                  <p className="font-display tabular text-[34px] leading-none font-semibold">{formatCurrency(totalSpent, 'SGD', 0)}</p>
                  <p className="mt-1.5 text-[14px] text-muted-foreground">
                    {totalBudget > 0 ? <>spent of {formatCurrency(totalBudget, 'SGD', 0)} budget</> : 'spent this month'}
                  </p>
                </div>
                {totalBudget > 0 ? (
                  <>
                    <div className="relative">
                      <div className="h-3 overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn('h-full rounded-full transition-[width] duration-500', totalSpent > totalBudget ? 'bg-negative' : totalSpent > expectedByNow ? 'bg-terracotta' : 'bg-sage')}
                          style={{ width: `${Math.min((totalSpent / totalBudget) * 100, 100)}%` }}
                        />
                      </div>
                      <span
                        aria-hidden
                        className="absolute -top-1.5 h-6 w-0.5 rounded-full bg-foreground"
                        style={{ left: `calc(${pace * 100}% - 1px)` }}
                        title="Where you'd be at an even pace"
                      />
                    </div>
                    <p className="text-[14px]">
                      {totalSpent <= expectedByNow ? (
                        <span className="font-semibold text-positive">{formatCurrency(expectedByNow - totalSpent, 'SGD', 0)} under pace</span>
                      ) : (
                        <span className="font-semibold text-negative">{formatCurrency(totalSpent - expectedByNow, 'SGD', 0)} ahead of pace</span>
                      )}
                      <span className="text-muted-foreground"> · the line marks an even spread across the month</span>
                    </p>
                  </>
                ) : (
                  <p className="text-[14px] text-muted-foreground">
                    Set budgets on <Link href="/categories" className="font-medium text-terracotta-ink underline underline-offset-2">Categories</Link> to see your pace.
                  </p>
                )}
                {overBudget.length > 0 && (
                  <ul className="space-y-1.5 border-t pt-3">
                    {overBudget.slice(0, 3).map(({ category, spent, budget: b }) => (
                      <li key={category.id} className="flex items-center justify-between gap-2 text-[14px]">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: catColor(category.color) }} />
                          <span className="truncate">{category.name}</span>
                        </span>
                        <span className="tabular shrink-0 font-semibold text-negative">{formatCurrency(spent - (b || 0), 'SGD', 0)} over</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* ── Needs attention ── */}
        {(dueSoon.length > 0 || staleDays > 7) && (
          <section aria-label="Needs attention" className="lg:col-span-12">
            <ul className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
              {dueSoon.slice(0, 4).map(({ r, due }) => {
                const d = daysUntil(due);
                return (
                  <li key={r.id} className="shrink-0">
                    <Link href="/subscriptions" className="flex min-h-12 items-center gap-2.5 rounded-2xl border bg-card px-3.5 py-2 text-[14px] hover:border-foreground/25">
                      <CalendarClock className="size-4 text-terracotta-ink" />
                      <span className="font-medium">{r.description || r.category?.name || 'Payment'}</span>
                      <span className="tabular text-muted-foreground">{formatCurrency(Number(r.amount))}</span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[12px] font-semibold">{d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`}</span>
                    </Link>
                  </li>
                );
              })}
              {staleDays > 7 && (
                <li className="shrink-0">
                  <Link href="/assets" className="flex min-h-12 items-center gap-2.5 rounded-2xl border bg-card px-3.5 py-2 text-[14px] hover:border-foreground/25">
                    <Clock className="size-4 text-terracotta-ink" />
                    <span className="font-medium">Asset values are {staleDays} days old</span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                </li>
              )}
            </ul>
          </section>
        )}

        {/* ── Trend ── */}
        <Card className="rounded-3xl lg:col-span-7">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2 space-y-0">
            <div>
              <CardTitle className="font-display text-[20px] font-semibold">Net worth over time</CardTitle>
              <CardDescription className="text-[13px]">
                Monthly snapshots{hist.history.length > 0 && <>, latest {format(parseISO(hist.history[hist.history.length - 1].snapshot_date), 'd MMM')}</>}
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              onClick={handleTakeSnapshot}
              disabled={snapshotLoading || nw.loading}
              className="h-11 rounded-xl px-3 text-[14px] text-muted-foreground hover:text-foreground"
              title="Snapshots are saved automatically every day. This saves one now; it replaces this month's rather than adding another."
            >
              <Camera className="size-4" />
              {snapshotLoading ? 'Saving…' : 'Save snapshot'}
            </Button>
          </CardHeader>
          <CardContent>
            {hist.error ? (
              <ErrorState compact title="Couldn't load history" message={hist.error} onRetry={() => hist.refetch()} />
            ) : hist.loading ? (
              <Skeleton className="h-[300px] w-full rounded-xl" />
            ) : (
              <NetWorthTrendChart data={hist.history} height={260} />
            )}
          </CardContent>
        </Card>

        {/* ── Composition ── */}
        <Card className="rounded-3xl lg:col-span-5">
          <CardHeader>
            <CardTitle className="font-display text-[20px] font-semibold">What you own</CardTitle>
            <CardDescription className="text-[13px]">Tap a category to see where it sits</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {nw.error && !nw.hasData ? (
              <ErrorState compact title="Couldn't load what you own" message={nw.error} onRetry={() => nw.refetch()} />
            ) : nw.loading ? (
              <Skeleton className="h-52 w-full rounded-xl" />
            ) : (
              <>
                <NetWorthChart data={nw.breakdown} selected={assetSel} onCategoryClick={setAssetSel} />
                {assetSel && nw.sourceBreakdown[assetSel] && (
                  <div className="rounded-2xl bg-muted/60 p-4">
                    <p className="mb-3 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">{assetSel} by platform</p>
                    <SourceBreakdownChart data={nw.sourceBreakdown[assetSel]} category={assetSel} color={selectedAssetColor} />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* ── Spending by category ── */}
        <Card className="rounded-3xl lg:col-span-7">
          <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
            <div>
              <CardTitle className="font-display text-[20px] font-semibold">Spending by category</CardTitle>
              <CardDescription className="text-[13px]">{format(now, 'MMMM')} · ticks mark each budget</CardDescription>
            </div>
            <Button asChild variant="ghost" className="h-11 rounded-xl px-3 text-[14px] text-muted-foreground hover:text-foreground">
              <Link href="/spending">
                All spending <ChevronRight className="size-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {spend.error ? (
              <ErrorState compact title="Couldn't load spending" message={spend.error} onRetry={() => spend.refetch()} />
            ) : spend.loading ? (
              <Skeleton className="h-52 w-full rounded-xl" />
            ) : (
              <SpendingChart data={spend.summary} budgets={budgetsByName} limit={7} />
            )}
          </CardContent>
        </Card>

        {/* ── Debts ── */}
        <Card className="rounded-3xl lg:col-span-5">
          <CardHeader>
            <CardTitle className="font-display text-[20px] font-semibold">What you owe</CardTitle>
            <CardDescription className="text-[13px]">Loans and card balances</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {nw.error && !nw.hasData ? (
              <ErrorState compact title="Couldn't load what you owe" message={nw.error} onRetry={() => nw.refetch()} />
            ) : nw.loading ? (
              <Skeleton className="h-52 w-full rounded-xl" />
            ) : (
              <>
                <LiabilitiesChart data={nw.breakdown} selected={debtSel} onCategoryClick={setDebtSel} />
                {debtSel && nw.sourceBreakdown[debtSel] && (
                  <div className="rounded-2xl bg-muted/60 p-4">
                    <p className="mb-3 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">{debtSel} by lender</p>
                    <SourceBreakdownChart data={nw.sourceBreakdown[debtSel]} category={debtSel} color={DATA.rose} />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* ── Weekly insight ── */}
        {insight && (
          <Card className="rounded-3xl lg:col-span-12">
            <CardContent className="flex gap-4 py-1">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-terracotta/15 text-terracotta-ink">
                <Sparkles className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold">
                  Weekly insight <span className="font-normal text-muted-foreground">· week of {format(new Date(insight.week_start), 'd MMM')}</span>
                </p>
                <p className="mt-1 text-[14px] leading-relaxed whitespace-pre-line text-foreground/85">{insight.analysis}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {overBudget.length > 3 && (
          <p className="flex items-center gap-2 text-[14px] text-negative lg:col-span-12">
            <AlertTriangle className="size-4" /> {overBudget.length} categories are over budget.{' '}
            <Link href="/categories" className="font-medium underline underline-offset-2">Review budgets</Link>
          </p>
        )}
      </div>
    </div>
  );
}

function Stat({ dot, label, value, tone }: { dot?: string; label: string; value: string; tone?: 'up' | 'down' }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-ink-foreground/70">
        {dot && <span className="size-2 rounded-full" style={{ background: dot }} />}
        {label}
      </dt>
      <dd className={cn('tabular text-[15px] font-semibold', tone === 'up' && 'text-[#B5D6BD]', tone === 'down' && 'text-[#F0B0B0]')}>{value}</dd>
    </div>
  );
}
