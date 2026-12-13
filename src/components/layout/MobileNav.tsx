'use client';

import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { LogOut, Moon, MoreHorizontal, Plus, Sun } from 'lucide-react';
import { isActivePath, mobileCoreNav, mobileCoreNavEnd, mobileMoreNav, type NavItem } from '@/lib/navigation';
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetClose, SheetDescription } from '@/components/ui/sheet';
import { TransitionLink } from './TransitionLink';
import { NavPrefSwitch } from './NavPrefSwitch';
import { openQuickAdd } from '@/components/forms/quickAddEvents';
import { useSignOut } from '@/hooks/useSignOut';

/**
 * Standard bottom tab bar for phones (and the Duo unfolded in portrait):
 * Home, Spend, a raised Add button in the middle, Assets, More.
 */
export function MobileNav() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const signOut = useSignOut();
  const isMoreActive = mobileMoreNav.some((item) => isActivePath(pathname, item.href));
  const isDark = resolvedTheme === 'dark';

  const tab = (item: NavItem) => {
    const active = isActivePath(pathname, item.href);
    return (
      <TransitionLink
        key={item.href}
        href={item.href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex min-h-[var(--mobile-nav-h)] flex-1 flex-col items-center justify-center gap-1 pt-2 pb-1.5 text-[12px] font-medium transition-colors',
          active ? 'text-sidebar-foreground' : 'text-sidebar-foreground/70 hover:text-sidebar-foreground'
        )}
      >
        <span className={cn('flex h-7 w-14 items-center justify-center rounded-full transition-colors', active && 'bg-sidebar-accent')}>
          <item.icon className={cn('size-5', active && 'text-sidebar-primary')} strokeWidth={active ? 2.1 : 1.8} />
        </span>
        <span className={cn(active && 'font-semibold')}>{item.short ?? item.name}</span>
      </TransitionLink>
    );
  };

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-sidebar-border bg-sidebar/95 pr-[var(--sar)] pb-[var(--sab)] pl-[var(--sal)] shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.45)] backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-xl items-stretch justify-around">
        {mobileCoreNav.map(tab)}

        <div className="flex flex-1 items-start justify-center">
          <button
            type="button"
            onClick={openQuickAdd}
            aria-label="Add expense"
            className="rail-primary -mt-4 flex size-14 items-center justify-center rounded-full ring-4 ring-background transition-transform active:scale-95"
          >
            <Plus className="size-6" strokeWidth={2.4} />
          </button>
        </div>

        {mobileCoreNavEnd.map(tab)}

        <Sheet>
          <SheetTrigger asChild>
            <button
              type="button"
              className={cn(
                'flex min-h-[var(--mobile-nav-h)] flex-1 flex-col items-center justify-center gap-1 pt-2 pb-1.5 text-[12px] font-medium transition-colors',
                isMoreActive ? 'text-sidebar-foreground' : 'text-sidebar-foreground/70 hover:text-sidebar-foreground'
              )}
            >
              <span className={cn('flex h-7 w-14 items-center justify-center rounded-full transition-colors', isMoreActive && 'bg-sidebar-accent')}>
                <MoreHorizontal className={cn('size-5', isMoreActive && 'text-sidebar-primary')} />
              </span>
              <span className={cn(isMoreActive && 'font-semibold')}>More</span>
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-3xl border-sidebar-border bg-sidebar text-sidebar-foreground" showCloseButton={false}>
            <div aria-hidden className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-sidebar-foreground/25" />
            <SheetHeader className="pb-2">
              <SheetTitle className="font-display text-xl text-sidebar-foreground">More</SheetTitle>
              <SheetDescription className="text-sidebar-foreground/70">Budgets, recurring payments and settings</SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-1 px-4 pb-[calc(var(--sab)+1.25rem)]">
              {mobileMoreNav.map((item) => {
                const active = isActivePath(pathname, item.href);
                return (
                  <SheetClose asChild key={item.href}>
                    <TransitionLink
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2 transition-colors',
                        active ? 'bg-sidebar-accent text-sidebar-foreground' : 'text-sidebar-foreground/85 hover:bg-sidebar-accent/60'
                      )}
                    >
                      <span className="flex size-10 items-center justify-center rounded-xl bg-sidebar-accent/70">
                        <item.icon className={cn('size-5', active && 'text-sidebar-primary')} />
                      </span>
                      <span className="flex flex-col">
                        <span className="text-[15px] font-medium">{item.name}</span>
                        {item.hint && <span className="text-[13px] text-sidebar-foreground/65">{item.hint}</span>}
                      </span>
                    </TransitionLink>
                  </SheetClose>
                );
              })}

              <div className="my-3 h-px bg-sidebar-border" />
              <NavPrefSwitch tone="sidebar" />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTheme(isDark ? 'light' : 'dark')}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-sidebar-accent/70 text-[14px] font-medium hover:bg-sidebar-accent"
                >
                  {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
                  {isDark ? 'Light' : 'Dark'} appearance
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-sidebar-accent/70 text-[14px] font-medium text-[#F2B8B8] hover:bg-sidebar-accent"
                >
                  <LogOut className="size-4" />
                  Sign out
                </button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
