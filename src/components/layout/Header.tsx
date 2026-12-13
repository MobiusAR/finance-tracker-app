'use client';

import { format } from 'date-fns';
import { LayoutDebugHotspot } from './LayoutDebugToggle';

interface HeaderProps {
  title: string;
  description?: string;
  /** Buttons or controls on the right. */
  actions?: React.ReactNode;
  /** Small line above the title (e.g. the date). Defaults to today's date. */
  eyebrow?: React.ReactNode;
}

export function Header({ title, description, actions, eyebrow }: HeaderProps) {
  return (
    <header className="mb-5 md:mb-8">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <p className="mb-1 text-[13px] font-medium tracking-wide text-muted-foreground">
            <LayoutDebugHotspot>{eyebrow ?? format(new Date(), 'EEEE, d MMMM')}</LayoutDebugHotspot>
          </p>
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight md:text-[34px]">
            <LayoutDebugHotspot>{title}</LayoutDebugHotspot>
          </h1>
          {description && <p className="mt-1 text-[14px] text-muted-foreground md:text-[15px]">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
