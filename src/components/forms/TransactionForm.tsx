'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { format, parseISO, subDays } from 'date-fns';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Transaction, SpendingCategory, CreateTransaction, UpdateTransaction } from '@/lib/supabase/types';
import { useSheetLayout } from '@/hooks/useMediaQuery';
import { useEntryHabits } from '@/hooks/useTransactions';
import { cn } from '@/lib/utils';
import { catColor } from '@/lib/colors';

export const LAST_CATEGORY_KEY = 'quick-add:last-category';

interface TransactionFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: SpendingCategory[];
  onSubmit: (data: CreateTransaction | UpdateTransaction) => Promise<unknown>;
  transaction?: Transaction | null;
  /** The parent shows its own success toast (e.g. with Undo). */
  silentSuccess?: boolean;
}

const today = () => format(new Date(), 'yyyy-MM-dd');
const yesterday = () => format(subDays(new Date(), 1), 'yyyy-MM-dd');

function readLastCategory(): string {
  try {
    return window.localStorage.getItem(LAST_CATEGORY_KEY) || '';
  } catch {
    return '';
  }
}

/** Accepts "12", "12.5", "12,50", "$12.50"; returns null when it is not a positive amount. */
function parseAmount(raw: string): number | null {
  const cleaned = raw.replace(/[^0-9.,]/g, '').replace(',', '.');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

/** Visible height (px) at or below which the sheet switches to its compact layout. */
const SHORT_VISIBLE_HEIGHT = 720;

/**
 * Keeps the open sheet inside the part of the screen the keyboard leaves
 * visible. iOS (especially a Home Screen app) does not shrink the layout
 * viewport when the keyboard opens; only window.visualViewport shrinks, and
 * it can also be panned (offsetTop). Fixed elements stay anchored to the
 * layout viewport, so a bottom sheet sized with dvh ends up behind the
 * keyboard. This mirrors the visual viewport onto <html>:
 *   --vvh        visible height
 *   --vv-bottom  distance from the layout viewport bottom to the visible bottom
 *                (the keyboard, roughly)
 * and sets data-vv-short when the visible height is small, which turns on the
 * compact spacing and the single-row category chips.
 */
function useVisualViewportFit(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    const vv = window.visualViewport;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const layoutH = root.clientHeight || window.innerHeight;
      const h = vv ? vv.height : window.innerHeight;
      const top = vv ? vv.offsetTop : 0;
      // Pinch-zoom also shrinks the visual viewport; ignore it then.
      const zoomed = vv ? vv.scale > 1.01 : false;
      const bottom = zoomed ? 0 : Math.max(0, window.innerHeight - h - top);
      root.style.setProperty('--vvh', `${Math.round(zoomed ? layoutH : h)}px`);
      root.style.setProperty('--vv-bottom', `${Math.round(bottom)}px`);
      root.toggleAttribute('data-vv-short', !zoomed && h <= SHORT_VISIBLE_HEIGHT);
      root.toggleAttribute('data-vv-tiny', !zoomed && h <= 400);
      root.toggleAttribute('data-vv-keyboard', bottom > 80);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    vv?.addEventListener('resize', schedule);
    vv?.addEventListener('scroll', schedule);
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      vv?.removeEventListener('resize', schedule);
      vv?.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      root.style.removeProperty('--vvh');
      root.style.removeProperty('--vv-bottom');
      root.removeAttribute('data-vv-short');
      root.removeAttribute('data-vv-tiny');
      root.removeAttribute('data-vv-keyboard');
    };
  }, [active]);
}

/**
 * Add / edit an expense. Built for speed: the amount is focused with a decimal
 * keypad, the category you used last is preselected, your most-used
 * categories are one tap away, the date defaults to today, and Return saves.
 * On touch screens it is a bottom sheet; on desktop a dialog.
 *
 * The sheet is sized to the visible area above the keyboard. Its body (amount,
 * category chips, Today / Yesterday) scrolls on its own, and Save sits in a
 * footer that stays just above the keyboard. The optional note and the
 * calendar date picker live behind "More details".
 */
export function TransactionForm({ open, onOpenChange, categories, onSubmit, transaction, silentSuccess }: TransactionFormProps) {
  const sheet = useSheetLayout();
  const isEditing = !!transaction;
  const { habits } = useEntryHabits(open);

  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [date, setDate] = useState<string>(today());
  const [showAll, setShowAll] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const addAnother = useRef(false);

  useVisualViewportFit(open && sheet);

  // Reset whenever the form opens (or switches to another transaction).
  useEffect(() => {
    if (!open) return;
    if (transaction) {
      const d = transaction.transaction_date.slice(0, 10);
      setAmount(String(transaction.amount));
      setCategoryId(transaction.category_id || '');
      setDescription(transaction.description || '');
      setDate(d);
      setCategoryTouched(true);
      // Show the optional fields straight away when this expense uses them.
      setMoreOpen(!!transaction.description || (d !== today() && d !== yesterday()));
    } else {
      setAmount('');
      setCategoryId(readLastCategory());
      setDescription('');
      setDate(today());
      setCategoryTouched(false);
      setMoreOpen(false);
    }
    setError(null);
    setShowAll(false);
  }, [transaction, open]);

  // Drop a remembered category that no longer exists.
  const validCategoryId = categories.some((c) => c.id === categoryId) ? categoryId : '';
  const customDate = date !== today() && date !== yesterday();

  const chips = useMemo(() => {
    const byId = new Map(categories.map((c) => [c.id, c]));
    const ordered = [
      ...habits.topCategoryIds.map((id) => byId.get(id)).filter((c): c is SpendingCategory => !!c),
      ...categories.filter((c) => !habits.topCategoryIds.includes(c.id)),
    ];
    if (showAll) return ordered;
    const top = ordered.slice(0, 6);
    const sel = byId.get(validCategoryId);
    if (sel && !top.includes(sel)) top[top.length - 1] = sel;
    return top;
  }, [categories, habits.topCategoryIds, showAll, validCategoryId]);

  const onDescriptionChange = (v: string) => {
    setDescription(v);
    // Infer the category from a description you have used before.
    if (categoryTouched) return;
    const match = habits.descriptions.find((d) => d.text.toLowerCase() === v.trim().toLowerCase());
    if (match?.categoryId && categories.some((c) => c.id === match.categoryId)) setCategoryId(match.categoryId);
  };

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const value = parseAmount(amount);
    if (value === null) {
      setError('Enter an amount above zero, like 12.50');
      amountRef.current?.focus();
      return;
    }
    setError(null);
    try {
      setLoading(true);
      await onSubmit({
        amount: value,
        category_id: validCategoryId || undefined,
        description: description.trim() || undefined,
        transaction_date: date,
      });
      if (validCategoryId) {
        try {
          window.localStorage.setItem(LAST_CATEGORY_KEY, validCategoryId);
        } catch {
          /* ignore */
        }
      }
      if (!silentSuccess) toast.success(isEditing ? 'Expense updated' : 'Expense added');
      if (addAnother.current && !isEditing) {
        setAmount('');
        setDescription('');
        setCategoryTouched(false);
        setMoreOpen(false);
        amountRef.current?.focus();
      } else {
        onOpenChange(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save. Check your connection and try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      addAnother.current = false;
      setLoading(false);
    }
  };

  const title = isEditing ? 'Edit expense' : 'Add expense';
  const desc = isEditing ? 'Change the amount, category, date or note.' : 'Amount, a category tap, done.';

  const moreSummary = [
    description.trim() ? 'note' : null,
    customDate ? format(parseISO(date), 'd MMM yyyy') : null,
  ].filter(Boolean).join(' · ');

  const fields = (
    <>
      {/* Amount */}
      <div>
        <Label htmlFor="amount" className="sr-only">Amount</Label>
        <div
          className={cn(
            'expense-amount flex items-baseline gap-2 rounded-2xl border bg-card px-4 py-3 transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20',
            error && 'border-negative'
          )}
        >
          <span className="font-display text-2xl text-muted-foreground">$</span>
          <input
            ref={amountRef}
            id="amount"
            name="amount"
            type="text"
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            autoFocus
            placeholder="0.00"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={!!error}
            aria-describedby={error ? 'amount-error' : undefined}
            className="expense-amount-input tabular w-full min-w-0 bg-transparent font-display text-[40px] leading-none font-semibold tracking-tight outline-none placeholder:text-muted-foreground/40 [@media(pointer:coarse)]:!text-[40px]"
          />
        </div>
        {error && (
          <p id="amount-error" className="mt-1.5 text-[13px] font-medium text-negative">
            {error}
          </p>
        )}
      </div>

      {/* Category */}
      <fieldset className="@container min-w-0">
        <legend className="expense-legend mb-2 flex w-full items-center justify-between text-[13px] font-medium text-muted-foreground">
          Category
        </legend>
        {/* Normally the chips wrap onto more rows so none is cut off. When the
            visible area is short (keyboard open, folded Duo) they become one
            compact row that scrolls sideways, with the next chip peeking in. */}
        <div
          role="radiogroup"
          aria-label="Category"
          className="expense-chips flex flex-wrap gap-2"
        >
          {chips.map((c) => {
            const selected = validCategoryId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setCategoryId(selected ? '' : c.id);
                  setCategoryTouched(true);
                }}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[14px] font-medium whitespace-nowrap transition-all',
                  selected ? 'border-transparent text-foreground shadow-sm' : 'border-border bg-card text-foreground/85 hover:border-foreground/30'
                )}
                style={selected ? { background: `color-mix(in oklab, ${catColor(c.color)} 22%, var(--card))` , boxShadow: `inset 0 0 0 1.5px ${catColor(c.color)}` } : undefined}
              >
                {selected ? <Check className="size-4" style={{ color: catColor(c.color) }} /> : <span className="size-2.5 rounded-full" style={{ background: catColor(c.color) }} />}
                {c.name}
              </button>
            );
          })}
          {categories.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3 text-[14px] font-medium whitespace-nowrap text-muted-foreground hover:text-foreground"
            >
              {showAll ? <>Fewer <ChevronUp className="size-4" /></> : <>All {categories.length} <ChevronDown className="size-4" /></>}
            </button>
          )}
          {categories.length === 0 && <p className="text-[14px] text-muted-foreground">No categories yet. You can add them on the Categories page.</p>}
        </div>
      </fieldset>

      {/* Date: Today / Yesterday stay one tap away. */}
      <div className="grid min-w-0 gap-2">
        <Label className="expense-legend text-[13px] text-muted-foreground">Date</Label>
        <div className="expense-date-row flex flex-wrap items-center gap-1.5">
          {[
            { v: today(), l: 'Today' },
            { v: yesterday(), l: 'Yesterday' },
          ].map((d) => (
            <button
              key={d.l}
              type="button"
              onClick={() => setDate(d.v)}
              aria-pressed={date === d.v}
              className={cn(
                'min-h-11 rounded-xl border px-3 text-[14px] font-medium transition-colors',
                date === d.v ? 'border-transparent bg-primary text-primary-foreground' : 'bg-card hover:border-foreground/30'
              )}
            >
              {d.l}
            </button>
          ))}
          {customDate && !moreOpen && (
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-pressed
              className="min-h-11 rounded-xl border border-transparent bg-primary px-3 text-[14px] font-medium text-primary-foreground"
            >
              {format(parseISO(date), 'd MMM yyyy')}
            </button>
          )}
        </div>
      </div>

      {/* Optional fields */}
      <div className="min-w-0">
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          aria-controls="expense-more-details"
          className="expense-more-toggle inline-flex min-h-11 items-center gap-1.5 rounded-lg pr-2 text-[14px] font-medium text-muted-foreground hover:text-foreground"
        >
          {moreOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          More details
          {!moreOpen && moreSummary && <span className="font-normal text-foreground/70">· {moreSummary}</span>}
        </button>
        {moreOpen && (
          <div id="expense-more-details" className="grid min-w-0 grid-cols-1 gap-4 pt-1">
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="description" className="text-[13px] text-muted-foreground">Note (optional)</Label>
              <Input
                id="description"
                list="description-suggestions"
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder="e.g. Hawker lunch"
                autoComplete="off"
                enterKeyHint="done"
                className="h-11 rounded-xl"
              />
              <datalist id="description-suggestions">
                {habits.descriptions.map((d) => (
                  <option key={d.text} value={d.text} />
                ))}
              </datalist>
            </div>
            <div className="grid min-w-0 gap-2">
              <Label htmlFor="date" className="text-[13px] text-muted-foreground">Another date</Label>
              <Input
                id="date"
                type="date"
                value={date}
                max={today()}
                onChange={(e) => e.target.value && setDate(e.target.value)}
                aria-label="Pick a date"
                className={cn('h-11 w-[11rem] max-w-full rounded-xl', customDate && 'border-ring')}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );

  const actions = (
    <>
      <Button type="submit" disabled={loading} className="expense-save h-12 flex-1 rounded-xl text-[15px] font-semibold">
        {loading ? 'Saving…' : isEditing ? 'Save changes' : 'Save expense'}
      </Button>
      {!isEditing ? (
        <Button
          type="submit"
          variant="outline"
          disabled={loading}
          onClick={() => (addAnother.current = true)}
          className="expense-secondary h-12 rounded-xl px-4 text-[15px]"
        >
          <span className="expense-secondary-long">Save and add another</span><span className="expense-secondary-short">Add another</span>
        </Button>
      ) : (
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="expense-secondary h-12 rounded-xl px-5 text-[15px]">
          Cancel
        </Button>
      )}
    </>
  );

  if (sheet) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="expense-sheet max-h-[92dvh] gap-0 overflow-hidden rounded-t-3xl px-5 pt-2 pb-0 pr-[max(1.25rem,var(--sar))] pl-[max(1.25rem,var(--sal))]"
        >
          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col" noValidate>
            <div aria-hidden className="expense-grabber mx-auto mb-2 h-1.5 w-10 shrink-0 rounded-full bg-foreground/15" />
            <SheetHeader className="expense-sheet-header shrink-0 px-0 pt-1 pb-4 pr-12">
              <SheetTitle className="font-display text-xl">{title}</SheetTitle>
              <SheetDescription className="expense-sheet-desc">{desc}</SheetDescription>
            </SheetHeader>
            <div className="expense-sheet-body flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-0">
              {fields}
            </div>
            <div className={cn('expense-sheet-footer flex shrink-0 gap-2 border-t border-border/60 px-0 pt-3 pb-[calc(var(--sab)+1rem)]', 'flex-col')}>
              {actions}
            </div>
          </form>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-4 overflow-hidden rounded-3xl p-6 sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{title}</DialogTitle>
          <DialogDescription>{desc}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col gap-5" noValidate>
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-1 -mx-1 py-1 -my-1">{fields}</div>
          <div className="flex flex-row-reverse gap-2 pt-1">{actions}</div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
