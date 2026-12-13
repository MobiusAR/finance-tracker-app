'use client';

import { ThemeToggle } from './ThemeToggle';
import { BrandMark } from './BrandMark';

/** Phone / unfolded-portrait top bar: the wordmark and a theme switch. Sign out lives in More. */
export function MobileHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 pt-[var(--sat)] pr-[max(0.5rem,var(--sar))] pl-[max(1rem,var(--sal))] backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between">
        <BrandMark />
        <ThemeToggle className="size-11 text-muted-foreground hover:text-foreground" />
      </div>
    </header>
  );
}
