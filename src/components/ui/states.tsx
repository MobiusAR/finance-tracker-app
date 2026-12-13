'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw, type LucideIcon } from 'lucide-react';
import { formatDistanceToNowStrict, format, isToday, isYesterday } from 'date-fns';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { Skeleton } from './skeleton';

/**
 * Shown instead of numbers when a query fails, so a failure never reads as
 * "you have nothing". Always offers a retry.
 */
export function ErrorState({
  title = "Couldn't load this",
  message,
  onRetry,
  compact,
  inverse,
  className,
}: {
  title?: string;
  message?: string | null;
  onRetry?: () => void;
  compact?: boolean;
  /** For use on the dark ink hero. */
  inverse?: boolean;
  className?: string;
}) {
  const [retrying, setRetrying] = useState(false);
  const retry = async () => {
    if (!onRetry) return;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };
  return (
    <div
      role="alert"
      className={cn(
        'flex rounded-2xl border text-left',
        inverse ? 'border-white/15 bg-white/[0.06] text-ink-foreground' : 'border-negative/30 bg-negative/[0.06]',
        compact ? 'flex-wrap items-center gap-3 px-3 py-2.5' : 'flex-col items-start gap-3 p-5 sm:flex-row sm:items-center',
        className
      )}
    >
      <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-negative/10 text-negative', compact ? 'size-8' : 'size-10')}>
        <AlertTriangle className={compact ? 'size-4' : 'size-5'} />
      </span>
      <div className="min-w-[11rem] flex-1">
        <p className="text-[14px] font-semibold">{title}</p>
        <p className={cn('text-[13px]', inverse ? 'text-ink-foreground/75' : 'text-muted-foreground')}>
          {message ? friendlyError(message) : 'Something went wrong while loading.'}
          {!compact && ' The figures here are hidden until it loads, so nothing shows as zero by mistake.'}
        </p>
      </div>
      {onRetry && (
        <Button
          variant="outline"
          onClick={retry}
          disabled={retrying}
          className={cn('h-11 shrink-0 rounded-xl px-4', inverse && 'border-transparent bg-ink-foreground text-ink hover:bg-ink-foreground/90 hover:text-ink dark:border-transparent dark:bg-ink-foreground dark:hover:bg-ink-foreground/90')}
        >
          <RefreshCw className={cn('size-4', retrying && 'animate-spin')} />
          Try again
        </Button>
      )}
    </div>
  );
}

function friendlyError(msg: string) {
  if (/fetch|network|Failed to fetch|NetworkError/i.test(msg)) return 'The connection dropped.';
  if (/JWT|auth|401|403/i.test(msg)) return 'Your session may have expired. Sign in again if this keeps happening.';
  return msg.endsWith('.') ? msg : msg + '.';
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-6 py-10 text-center', className)}>
      {Icon && (
        <span className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <Icon className="size-6" />
        </span>
      )}
      <div className="space-y-1">
        <p className="text-[15px] font-semibold">{title}</p>
        {description && <p className="mx-auto max-w-sm text-[14px] text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Generic page skeleton used by route loading and pages while their first query runs. */
export function PageSkeleton({ hero = true }: { hero?: boolean }) {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-8 w-44 rounded-lg" />
        <Skeleton className="h-4 w-64 rounded-md" />
      </div>
      {hero && <Skeleton className="h-48 w-full rounded-3xl" />}
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
      <Skeleton className="h-40 rounded-2xl" />
    </div>
  );
}

export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl px-1 py-2">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-2/5 rounded" />
            <Skeleton className="h-3 w-1/4 rounded" />
          </div>
          <Skeleton className="h-4 w-16 rounded" />
        </div>
      ))}
    </div>
  );
}

/** "Updated 2 min ago" that keeps itself current. */
export function UpdatedAt({ at, prefix = 'Updated', className }: { at: number | string | Date | null | undefined; prefix?: string; className?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  if (!at) return null;
  const d = new Date(at);
  if (Number.isNaN(d.getTime()) || d.getTime() === 0) return null;
  const age = now - d.getTime();
  const text =
    age < 45_000
      ? 'just now'
      : age < 6 * 3600_000
        ? `${formatDistanceToNowStrict(d)} ago`
        : isToday(d)
          ? `today, ${format(d, 'h:mm a')}`
          : isYesterday(d)
            ? `yesterday, ${format(d, 'h:mm a')}`
            : format(d, 'd MMM, h:mm a');
  return (
    <time dateTime={d.toISOString()} title={format(d, 'd MMM yyyy, h:mm a')} className={cn('text-[13px] text-muted-foreground', className)}>
      {prefix} {text}
    </time>
  );
}
