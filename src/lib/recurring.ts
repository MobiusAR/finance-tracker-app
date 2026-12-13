import { addDays, addMonths, addYears, differenceInCalendarDays, getDaysInMonth, parseISO, startOfDay } from 'date-fns';
import type { RecurringTransaction } from '@/lib/supabase/types';

/** Next date a recurring payment falls due, from today (inclusive). Null when inactive or ended. */
export function nextDueDate(r: RecurringTransaction, from: Date = new Date()): Date | null {
  if (!r.is_active) return null;
  const today = startOfDay(from);
  const start = startOfDay(parseISO(r.start_date));
  const base = start > today ? start : today;
  let next: Date | null = null;

  if (r.frequency === 'weekly') {
    const dow = r.day_of_week ?? start.getDay();
    next = addDays(base, (dow - base.getDay() + 7) % 7);
  } else if (r.frequency === 'monthly') {
    const dom = r.day_of_month ?? start.getDate();
    const inMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), Math.min(dom, getDaysInMonth(d)));
    next = inMonth(base);
    if (next < base) next = inMonth(addMonths(new Date(base.getFullYear(), base.getMonth(), 1), 1));
  } else {
    const moy = (r.month_of_year ?? start.getMonth() + 1) - 1;
    const dom = r.day_of_month ?? start.getDate();
    const at = (y: number) => new Date(y, moy, Math.min(dom, getDaysInMonth(new Date(y, moy, 1))));
    next = at(base.getFullYear());
    if (next < base) next = at(addYears(base, 1).getFullYear());
  }

  if (r.end_date && next > startOfDay(parseISO(r.end_date))) return null;
  return next;
}

export function daysUntil(d: Date, from: Date = new Date()) {
  return differenceInCalendarDays(d, from);
}
