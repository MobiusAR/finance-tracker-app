'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-5 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-negative/10 text-negative">
        <AlertTriangle className="size-7" />
      </span>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">This page hit a snag</h1>
        <p className="text-[15px] text-muted-foreground">
          Something broke while showing it. Your data is safe; nothing was changed. Try again, or head back to the dashboard.
        </p>
        {error.digest && <p className="text-[13px] text-muted-foreground">Reference {error.digest}</p>}
      </div>
      <div className="flex gap-2">
        <Button onClick={reset} className="h-11 rounded-xl px-5">
          <RefreshCw className="size-4" /> Try again
        </Button>
        <Button asChild variant="outline" className="h-11 rounded-xl px-5">
          <Link href="/"><Home className="size-4" /> Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
