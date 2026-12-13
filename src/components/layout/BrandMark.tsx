import { cn } from '@/lib/utils';

/**
 * The app's mark: a terracotta hearth arc over a ledger line, in the brand's
 * colours. Used in the sidebar, phone header and login.
 */
export function BrandGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-8', className)}>
      <rect width="32" height="32" rx="9" fill="var(--ink)" />
      <path d="M8 21a8 8 0 0 1 16 0" fill="none" stroke="var(--terracotta)" strokeWidth="3" strokeLinecap="round" />
      <path d="M8 25h16" stroke="var(--ink-foreground)" strokeOpacity=".85" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16" cy="13" r="2" fill="#E3BF7A" />
    </svg>
  );
}

export function BrandMark({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'sidebar' }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <BrandGlyph className="size-8" />
      <span className={cn('font-display text-[19px] leading-none font-semibold tracking-tight', tone === 'sidebar' ? 'text-sidebar-foreground' : 'text-foreground')}>
        Finance Tracker
      </span>
    </span>
  );
}
