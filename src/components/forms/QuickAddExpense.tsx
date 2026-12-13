'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { TransactionForm } from '@/components/forms/TransactionForm';
import { useSpendingCategories, useAddTransaction, useDeleteTransaction } from '@/hooks/useTransactions';
import { CreateTransaction, Transaction, UpdateTransaction } from '@/lib/supabase/types';
import { formatCurrency } from '@/lib/format';
import { QUICK_ADD_EVENT } from './quickAddEvents';

export { QUICK_ADD_EVENT } from './quickAddEvents';

/**
 * The global add-expense sheet. Opens from the sidebar button, the bottom
 * bar's Add, the Duo rail's Add, the N key, and the home-screen shortcut
 * (/?add=expense, declared in manifest.json).
 */
export function QuickAddExpense() {
  const [open, setOpen] = useState(false);
  const { categories } = useSpendingCategories();
  const addTransaction = useAddTransaction();
  const deleteTransaction = useDeleteTransaction();

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(QUICK_ADD_EVENT, onOpen);

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'n' && e.key !== 'N') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      setOpen(true);
    };
    window.addEventListener('keydown', onKey);

    // Deep link from the home-screen shortcut.
    const url = new URL(window.location.href);
    if (url.searchParams.get('add') === 'expense') {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off read of the launch URL
      setOpen(true);
      url.searchParams.delete('add');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }

    return () => {
      window.removeEventListener(QUICK_ADD_EVENT, onOpen);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleSubmit = async (data: CreateTransaction | UpdateTransaction) => {
    const created = (await addTransaction.mutateAsync(data as CreateTransaction)) as Transaction | null;
    const cat = categories.find((c) => c.id === data.category_id);
    toast.success(`Added ${formatCurrency(Number(data.amount))}${cat ? ` to ${cat.name}` : ''}`, {
      action: created?.id
        ? {
            label: 'Undo',
            onClick: async () => {
              try {
                await deleteTransaction.mutateAsync(created.id);
                toast.success('Removed');
              } catch {
                toast.error('Could not undo. Delete it from Spending instead.');
              }
            },
          }
        : undefined,
    });
  };

  return <TransactionForm open={open} onOpenChange={setOpen} categories={categories} onSubmit={handleSubmit} silentSuccess />;
}
