import Link from 'next/link';
import { Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center gap-5 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <Compass className="size-7" />
      </span>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Nothing here</h1>
        <p className="text-[15px] text-muted-foreground">That page doesn&apos;t exist. It may have moved.</p>
      </div>
      <Link href="/" className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-[15px] font-medium text-primary-foreground">
        Back to the dashboard
      </Link>
    </div>
  );
}
