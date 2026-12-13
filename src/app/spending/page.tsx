'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { addMonths, format, isSameMonth, isToday, isYesterday, parseISO, subMonths } from 'date-fns';
import { BarChart3, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, MoreHorizontal, Pencil, Plus, Receipt, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/states';
import { Skeleton } from '@/components/ui/skeleton';
import { SpendingChart } from '@/components/charts/SpendingChart';
import { MonthlySpendingTrendChart } from '@/components/charts/lazy';
import { TransactionForm } from '@/components/forms/TransactionForm';
import { openQuickAdd } from '@/components/forms/quickAddEvents';
import { useTransactions, useSpendingCategories, useSpendingSummary, useMonthlySpendingTrend, useAllTransactions } from '@/hooks/useTransactions';
import { Transaction, CreateTransaction, UpdateTransaction } from '@/lib/supabase/types';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';
import { catColor } from '@/lib/colors';

function dayLabel(date: string) {
  const d = parseISO(date);
  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'EEEE d MMM');
}

export default function SpendingPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { transactions, loading, error, refetch, createTransaction, updateTransaction, deleteTransaction } = useTransactions(currentMonth);
  const { categories } = useSpendingCategories();
  const summaryQ = useSpendingSummary(1, currentMonth);
  const trendQ = useMonthlySpendingTrend(12);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [amountMin, setAmountMin] = useState('');
  const [amountMax, setAmountMax] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const hasActiveFilters = !!(searchQuery || categoryFilter !== 'all' || amountMin || amountMax);
  const isSearchingAll = searchQuery.trim().length > 0;
  const allQ = useAllTransactions(isSearchingAll);

  const clearAllFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setAmountMin('');
    setAmountMax('');
  };

  const sourceTransactions = isSearchingAll ? allQ.transactions : transactions;
  const filteredTransactions = useMemo(
    () =>
      sourceTransactions.filter((t) => {
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const hit =
            t.description?.toLowerCase().includes(q) ||
            t.category?.name?.toLowerCase().includes(q) ||
            (t.amount ? formatCurrency(t.amount).includes(q) : false);
          if (!hit) return false;
        }
        if (categoryFilter === 'uncategorized' && t.category_id) return false;
        if (categoryFilter !== 'all' && categoryFilter !== 'uncategorized' && t.category_id !== categoryFilter) return false;
        if (amountMin && Number(t.amount) < Number(amountMin)) return false;
        if (amountMax && Number(t.amount) > Number(amountMax)) return false;
        return true;
      }),
    [sourceTransactions, searchQuery, categoryFilter, amountMin, amountMax]
  );

  const days = useMemo(() => {
    const by: Record<string, Transaction[]> = {};
    filteredTransactions.forEach((t) => {
      const d = t.transaction_date.slice(0, 10);
      (by[d] ||= []).push(t);
    });
    return Object.entries(by)
      .sort(([a], [b]) => (a < b ? 1 : -1))
      .map(([date, items]) => ({ date, items, total: items.reduce((s, t) => s + Number(t.amount), 0) }));
  }, [filteredTransactions]);

  const toggleDay = (date: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(date)) next.delete(date);
      else next.add(date);
      return next;
    });

  const handleSubmit = async (data: CreateTransaction | UpdateTransaction) => {
    if (editingTransaction) {
      await updateTransaction(editingTransaction.id, data);
      setEditingTransaction(null);
    } else {
      await createTransaction(data as CreateTransaction);
    }
  };

  // Delete straight away with Undo, rather than a confirm dialog and then Undo.
  const handleDelete = async (t: Transaction) => {
    try {
      await deleteTransaction(t.id);
      toast.success(`Deleted ${t.description || t.category?.name || 'expense'} (${formatCurrency(t.amount)})`, {
        action: {
          label: 'Undo',
          onClick: async () => {
            try {
              await createTransaction({
                amount: t.amount,
                category_id: t.category_id || undefined,
                description: t.description || undefined,
                transaction_date: t.transaction_date.slice(0, 10),
              });
              toast.success('Restored');
            } catch {
              toast.error('Could not restore it');
            }
          },
        },
      });
    } catch {
      toast.error('Could not delete. Check your connection and try again.');
    }
  };

  const edit = (t: Transaction) => {
    setEditingTransaction(t);
    setFormOpen(true);
  };

  const monthlyTotal = transactions.reduce((s, t) => s + Number(t.amount), 0);
  const filteredTotal = filteredTransactions.reduce((s, t) => s + Number(t.amount), 0);
  const totalBudget = categories.reduce((s, c) => s + (Number(c.budget_amount) || 0), 0);
  const budgetsByName = Object.fromEntries(categories.map((c) => [c.name, c.budget_amount]));
  const isCurrentMonth = isSameMonth(currentMonth, new Date());
  const listLoading = isSearchingAll ? allQ.loading : loading;
  const listError = isSearchingAll ? allQ.error : error;

  const monthSwitcher = (
    <div className="flex items-center gap-1 rounded-2xl border bg-card p-1" role="group" aria-label="Month">
      <Button variant="ghost" size="icon" className="size-11 rounded-xl" onClick={() => setCurrentMonth((m) => subMonths(m, 1))} aria-label="Previous month">
        <ChevronLeft className="size-5" />
      </Button>
      <button
        type="button"
        onClick={() => setCurrentMonth(new Date())}
        className="min-h-11 min-w-28 rounded-xl px-2 text-[15px] font-semibold hover:bg-muted"
        title={isCurrentMonth ? undefined : 'Back to this month'}
      >
        {format(currentMonth, 'MMM yyyy')}
      </button>
      <Button
        variant="ghost"
        size="icon"
        className="size-11 rounded-xl"
        onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
        disabled={isCurrentMonth}
        aria-label="Next month"
      >
        <ChevronRight className="size-5" />
      </Button>
    </div>
  );

  const insights = (
    <>
      <Card className="rounded-3xl">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-[20px] font-semibold">By category</CardTitle>
          <CardDescription className="text-[13px]">{format(currentMonth, 'MMMM')} · ticks mark each budget</CardDescription>
        </CardHeader>
        <CardContent>
          {summaryQ.error ? (
            <ErrorState compact message={summaryQ.error} onRetry={() => summaryQ.refetch()} />
          ) : summaryQ.loading ? (
            <Skeleton className="h-48 rounded-xl" />
          ) : (
            <SpendingChart data={summaryQ.summary} budgets={budgetsByName} />
          )}
        </CardContent>
      </Card>
      <Card className="rounded-3xl">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-[20px] font-semibold">Last 12 months</CardTitle>
          <CardDescription className="text-[13px]">Selected month highlighted</CardDescription>
        </CardHeader>
        <CardContent>
          {trendQ.error ? (
            <ErrorState compact message={trendQ.error} onRetry={() => trendQ.refetch()} />
          ) : trendQ.loading ? (
            <Skeleton className="h-[220px] rounded-xl" />
          ) : (
            <MonthlySpendingTrendChart data={trendQ.trend} budget={totalBudget} highlight={format(currentMonth, 'yyyy-MM')} />
          )}
        </CardContent>
      </Card>
    </>
  );

  return (
    <div>
      <Header
        title="Spending"
        actions={
          <>
            {monthSwitcher}
            <Button asChild variant="outline" className="hidden h-11 rounded-xl sm:inline-flex">
              <Link href="/subscriptions">
                <CalendarDays className="size-4" /> Subscriptions
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 space-y-4 lg:col-span-7">
          {/* Sticky month summary */}
          <div className="sticky top-[calc(var(--sat)+0.5rem)] z-20 bars:top-[calc(var(--sat)+4rem)]">
            <div className="rounded-2xl border bg-card/90 px-4 py-3 shadow-[0_10px_30px_-20px_rgba(27,38,59,0.5)] backdrop-blur-xl">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="font-display tabular text-[26px] leading-none font-semibold">
                  {loading ? <span className="inline-block h-6 w-24 animate-pulse rounded-md bg-accent align-middle" /> : error ? '—' : formatCurrency(monthlyTotal, 'SGD', 0)}
                </p>
                <p className="text-[14px] text-muted-foreground">
                  {error ? 'Unavailable right now' : <>{transactions.length} {transactions.length === 1 ? 'expense' : 'expenses'}</>}
                  {totalBudget > 0 && !error && <> · {Math.round((monthlyTotal / totalBudget) * 100)}% of {formatCurrency(totalBudget, 'SGD', 0)}</>}
                </p>
              </div>
              {totalBudget > 0 && !error && (
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn('h-full rounded-full', monthlyTotal > totalBudget ? 'bg-negative' : 'bg-terracotta')}
                    style={{ width: `${Math.min((monthlyTotal / totalBudget) * 100, 100)}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Search & filters, always available */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  aria-label="Search all expenses"
                  placeholder="Search expenses"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-11 rounded-xl pr-10 pl-10"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
              <Button
                variant={showFilters ? 'default' : 'outline'}
                size="icon"
                className="size-11 shrink-0 rounded-xl"
                onClick={() => setShowFilters((v) => !v)}
                aria-expanded={showFilters}
                aria-label="Filters"
              >
                <SlidersHorizontal className="size-4" />
              </Button>
            </div>

            {showFilters && (
              <div className="grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <div className="space-y-1.5">
                  <label htmlFor="f-cat" className="text-[13px] font-medium text-muted-foreground">Category</label>
                  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger id="f-cat" className="h-11 w-full rounded-xl">
                      <SelectValue placeholder="All categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All categories</SelectItem>
                      <SelectItem value="uncategorized">Uncategorised</SelectItem>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          <span className="flex items-center gap-2">
                            <span className="size-2.5 rounded-full" style={{ backgroundColor: catColor(cat.color) }} />
                            {cat.name}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2">
                  <div className="flex-1 space-y-1.5">
                    <label htmlFor="f-min" className="text-[13px] font-medium text-muted-foreground">Min ($)</label>
                    <Input id="f-min" inputMode="decimal" placeholder="0" value={amountMin} onChange={(e) => setAmountMin(e.target.value)} className="h-11 rounded-xl" />
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <label htmlFor="f-max" className="text-[13px] font-medium text-muted-foreground">Max ($)</label>
                    <Input id="f-max" inputMode="decimal" placeholder="Any" value={amountMax} onChange={(e) => setAmountMax(e.target.value)} className="h-11 rounded-xl" />
                  </div>
                </div>
                {hasActiveFilters && (
                  <Button variant="ghost" onClick={clearAllFilters} className="h-11 rounded-xl">
                    <X className="size-4" /> Clear
                  </Button>
                )}
              </div>
            )}

            {hasActiveFilters && (
              <p className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted-foreground">
                <span>
                  {isSearchingAll ? 'All history · ' : ''}
                  {filteredTransactions.length} of {sourceTransactions.length} shown · {formatCurrency(filteredTotal, 'SGD', 0)}
                </span>
                <button type="button" onClick={clearAllFilters} className="min-h-11 font-medium text-foreground underline underline-offset-2">
                  Clear filters
                </button>
              </p>
            )}
          </div>

          {/* The list */}
          {listError ? (
            <ErrorState title="Couldn't load expenses" message={listError} onRetry={() => (isSearchingAll ? allQ.refetch() : refetch())} />
          ) : listLoading ? (
            <Card className="rounded-3xl"><CardContent className="pt-2"><ListSkeleton rows={7} /></CardContent></Card>
          ) : !isSearchingAll && transactions.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title={`Nothing logged for ${format(currentMonth, 'MMMM')}`}
              description={isCurrentMonth ? 'Add your first expense; it takes a few seconds.' : 'No expenses were recorded this month.'}
              action={
                isCurrentMonth ? (
                  <Button onClick={openQuickAdd} className="h-11 rounded-xl px-5">
                    <Plus className="size-4" /> Add expense
                  </Button>
                ) : undefined
              }
            />
          ) : filteredTransactions.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matches"
              description={isSearchingAll ? 'Nothing in your history matches that search.' : 'No expenses match these filters.'}
              action={<Button variant="outline" onClick={clearAllFilters} className="h-11 rounded-xl">Clear filters</Button>}
            />
          ) : (
            <div className="overflow-clip rounded-3xl border bg-card">
              {days.map(({ date, items, total }) => {
                const open = !collapsed.has(date);
                return (
                  <section key={date} aria-label={dayLabel(date)} className="border-b last:border-b-0">
                    <h2 className="sticky top-[calc(var(--sat)+5.25rem)] z-10 bars:top-[calc(var(--sat)+8.75rem)]">
                      <button
                        type="button"
                        onClick={() => toggleDay(date)}
                        aria-expanded={open}
                        className="flex min-h-11 w-full items-center justify-between gap-3 bg-card/95 px-4 py-2 text-left font-sans backdrop-blur-md hover:bg-muted/60 sm:px-5"
                      >
                        <span className="flex items-center gap-2">
                          <ChevronDown className={cn('size-4 text-muted-foreground transition-transform', !open && '-rotate-90')} />
                          <span className="text-[14px] font-semibold">{dayLabel(date)}</span>
                          <span className="text-[13px] text-muted-foreground">{items.length}</span>
                        </span>
                        <span className="tabular text-[14px] font-semibold text-muted-foreground">{formatCurrency(total)}</span>
                      </button>
                    </h2>
                    {open && (
                      <ul>
                        {items.map((t) => (
                          <li key={t.id} className="group flex items-center gap-1 pr-2 pl-2 sm:pr-3">
                            <button
                              type="button"
                              onClick={() => edit(t)}
                              className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-muted/50 sm:px-3"
                            >
                              <span
                                aria-hidden
                                className="flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-bold"
                                style={{
                                  background: `color-mix(in oklab, ${catColor(t.category?.color)} 18%, var(--card))`,
                                  color: catColor(t.category?.color),
                                }}
                              >
                                {(t.category?.name ?? '?').slice(0, 1)}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[15px] font-medium">{t.description || t.category?.name || 'Expense'}</span>
                                <span className="block truncate text-[13px] text-muted-foreground">
                                  {t.description ? t.category?.name ?? 'Uncategorised' : t.category ? 'No note' : 'Uncategorised'}
                                  {isSearchingAll && <> · {format(parseISO(t.transaction_date), 'd MMM yyyy')}</>}
                                </span>
                              </span>
                              <span className="tabular shrink-0 text-[15px] font-semibold">{formatCurrency(t.amount)}</span>
                            </button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="size-11 shrink-0 rounded-xl text-muted-foreground" aria-label={`Actions for ${t.description || 'expense'}`}>
                                  <MoreHorizontal className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="rounded-xl">
                                <DropdownMenuItem onClick={() => edit(t)} className="min-h-11 gap-2 rounded-lg">
                                  <Pencil className="size-4" /> Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleDelete(t)} variant="destructive" className="min-h-11 gap-2 rounded-lg">
                                  <Trash2 className="size-4" /> Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {/* Phones: the charts sit below the list, folded away */}
          <details className="group rounded-3xl border bg-card lg:hidden" onToggle={(e) => setInsightsOpen((e.target as HTMLDetailsElement).open)}>
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-5 text-[15px] font-semibold">
              <span className="flex items-center gap-2"><BarChart3 className="size-4 text-terracotta-ink" /> Breakdown and 12-month trend</span>
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
            </summary>
            {insightsOpen && <div className="space-y-4 p-3 pt-0 [&>div]:border-0 [&>div]:shadow-none">{insights}</div>}
          </details>
        </div>

        {/* Desktop: charts beside the list */}
        <aside className="hidden space-y-5 lg:sticky lg:top-[calc(var(--sat)+2rem)] lg:col-span-5 lg:block">{insights}</aside>
      </div>

      <TransactionForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingTransaction(null);
        }}
        categories={categories}
        onSubmit={handleSubmit}
        transaction={editingTransaction}
      />
    </div>
  );
}
