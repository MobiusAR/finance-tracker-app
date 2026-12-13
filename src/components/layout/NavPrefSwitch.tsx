'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { readNavPref, writeNavPref, type NavPref } from './railLayout';

const OPTIONS: { value: NavPref; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'bars', label: 'Bottom bar' },
  { value: 'rail', label: 'Side rail' },
];

/**
 * Lets anyone pick the navigation style on this device. "Auto" uses the side
 * rail only on an iPhone Duo and the bottom bar everywhere else.
 */
export function NavPrefSwitch({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'sidebar' }) {
  // Only rendered inside menus and sheets (client side), so reading storage up front is safe.
  const [pref, setPref] = useState<NavPref>(() => (typeof window === 'undefined' ? 'auto' : readNavPref()));

  const choose = (p: NavPref) => {
    writeNavPref(p);
    setPref(p);
    window.__applyRailLayout?.();
  };

  return (
    <div className={cn('space-y-2', className)}>
      <p id="nav-pref-label" className={cn('text-[13px] font-medium', tone === 'sidebar' ? 'text-sidebar-foreground/80' : 'text-muted-foreground')}>
        Navigation
      </p>
      <div role="radiogroup" aria-labelledby="nav-pref-label" className={cn('grid grid-cols-3 gap-1 rounded-xl p-1', tone === 'sidebar' ? 'bg-sidebar-accent/60' : 'bg-muted')}>
        {OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={pref === o.value}
            onClick={() => choose(o.value)}
            className={cn(
              'min-h-11 rounded-lg px-2 text-[13px] font-medium transition-colors',
              pref === o.value
                ? tone === 'sidebar'
                  ? 'bg-sidebar text-sidebar-foreground shadow-sm'
                  : 'bg-card text-foreground shadow-sm'
                : tone === 'sidebar'
                  ? 'text-sidebar-foreground/70 hover:text-sidebar-foreground'
                  : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className={cn('text-[13px] leading-snug', tone === 'sidebar' ? 'text-sidebar-foreground/70' : 'text-muted-foreground')}>
        Auto uses the side rail on an iPhone Duo and the bottom bar on other phones.
      </p>
    </div>
  );
}
