'use client';

import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { LogOut, Plus } from 'lucide-react';
import { isActivePath, navigation } from '@/lib/navigation';
import { TransitionLink } from './TransitionLink';
import { ThemeToggle } from './ThemeToggle';
import { BrandMark } from './BrandMark';
import { openQuickAdd } from '@/components/forms/quickAddEvents';
import { useSignOut } from '@/hooks/useSignOut';

/** Desktop (lg+) sidebar. Add expense lives here instead of a floating button, so nothing covers figures. */
export function Sidebar() {
  const pathname = usePathname();
  const signOut = useSignOut();

  return (
    <aside className="fixed top-0 left-0 z-40 flex h-dvh w-[calc(16rem+var(--sal))] flex-col bg-sidebar pt-[var(--sat)] pb-[var(--sab)] pl-[var(--sal)] text-sidebar-foreground">
      <div className="flex h-20 shrink-0 items-center px-6">
        <BrandMark tone="sidebar" />
      </div>

      <div className="px-4 pb-4">
        <button
          type="button"
          onClick={openQuickAdd}
          className="rail-primary group flex h-12 w-full items-center gap-3 rounded-xl px-4 text-[15px] font-semibold"
        >
          <Plus className="size-5" strokeWidth={2.4} />
          Add expense
          <kbd className="ml-auto rounded-md bg-black/15 px-1.5 py-0.5 font-sans text-[12px] font-medium text-white/85">N</kbd>
        </button>
      </div>

      <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-4">
        {navigation.map((item) => {
          const isActive = isActivePath(pathname, item.href);
          return (
            <TransitionLink
              key={item.name}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors duration-200',
                isActive
                  ? 'bg-sidebar-accent font-semibold text-sidebar-foreground'
                  : 'font-medium text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
              )}
            >
              {isActive && <span aria-hidden className="absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-full bg-terracotta" />}
              <item.icon className={cn('size-5 shrink-0', isActive && 'text-terracotta')} />
              <span className="truncate">{item.name}</span>
            </TransitionLink>
          );
        })}
      </nav>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-sidebar-border px-4 py-3">
        <button
          type="button"
          onClick={signOut}
          className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-[14px] font-medium text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
        >
          <LogOut className="size-4" />
          Sign out
        </button>
        <ThemeToggle className="size-11 text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground" />
      </div>
    </aside>
  );
}
