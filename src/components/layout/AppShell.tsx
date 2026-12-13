'use client';

import { usePathname } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { MobileHeader } from './MobileHeader';
import { RightRail } from './RightRail';
import { QuickAddExpense } from '@/components/forms/QuickAddExpense';
import { LayoutDebug } from './LayoutDebug';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage =
    pathname.startsWith('/login') ||
    pathname.startsWith('/auth') ||
    pathname.startsWith('/offline');

  if (isAuthPage) {
    return <>{children}</>;
  }

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-card focus:px-4 focus:py-3 focus:shadow-lg"
      >
        Skip to content
      </a>

      {/* Desktop (lg+): full left sidebar */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {/* Phones, tablets and the unfolded Duo in portrait: standard top and bottom bars */}
      <div className="hidden bars:block">
        <MobileHeader />
      </div>

      {/* iPhone Duo only (folded, and unfolded landscape): right-side vertical rail */}
      <div className="hidden rail:block">
        <RightRail />
      </div>

      {/* Main content. Background stays full-bleed; only the inner content
          is padded away from the bars/rail and the (asymmetric) safe areas. */}
      <main
        id="main"
        className="min-h-dvh bg-background lg:ml-[calc(16rem+var(--sal))] bars:pb-[calc(var(--mobile-nav-h)+var(--sab)+2rem)] rail:pb-[calc(var(--sab)+1rem)]"
      >
        <div className="mx-auto w-full max-w-6xl px-8 py-8 lg:pt-[calc(var(--sat)+2rem)] bars:max-w-3xl bars:py-5 bars:pr-[max(1rem,var(--sar))] bars:pl-[max(1rem,var(--sal))] rail:pt-[calc(var(--sat)+1rem)] rail:pr-[var(--rail-pr)] rail:pl-[var(--rail-pl)]">
          {children}
        </div>
      </main>

      <div className="hidden bars:block">
        <MobileNav />
      </div>

      {/* Global quick-add sheet: opened from the sidebar, the bottom bar, the rail, N, or ?add=expense */}
      <QuickAddExpense />
      <LayoutDebug />
    </>
  );
}
