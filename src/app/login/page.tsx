'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { BrandGlyph } from '@/components/layout/BrandMark';
import { cn } from '@/lib/utils';

type Mode = 'password' | 'link';

function friendly(msg: string) {
  if (/invalid login credentials/i.test(msg)) return 'That email and password don’t match. Check both and try again.';
  if (/rate limit|too many/i.test(msg)) return 'Too many attempts. Wait a minute, then try again.';
  if (/fetch|network/i.test(msg)) return 'Can’t reach the server. Check your connection.';
  if (/signups? not allowed|user not found/i.test(msg)) return 'There’s no account for that email.';
  return msg;
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  // Errors handed back by /auth/callback.
  useEffect(() => {
    const e = new URL(window.location.href).searchParams.get('error');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off read of the URL
    if (e) setError(e === 'Could not authenticate' ? 'That sign-in link has expired or was already used. Request a new one.' : e);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      if (mode === 'password') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push('/');
        router.refresh();
      } else {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        setSent(true);
      }
    } catch (err) {
      setError(friendly(err instanceof Error ? err.message : 'Sign-in failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[1.1fr_1fr]">
      {/* Brand side */}
      <section className="paper-grain relative flex flex-col justify-between overflow-hidden bg-ink px-6 pt-[calc(var(--sat)+1.5rem)] pb-8 text-ink-foreground sm:px-10 lg:px-14 lg:py-14">
        <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-32 size-[28rem] rounded-full bg-terracotta/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -top-20 -left-24 size-72 rounded-full bg-[#E3BF7A]/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <BrandGlyph className="size-10 ring-1 ring-white/10 rounded-[11px]" />
          <span className="font-display text-xl font-semibold">Finance Tracker</span>
        </div>

        <div className="relative mt-10 max-w-md lg:mt-0">
          <h1 className="text-[clamp(2rem,6vw,3.4rem)] leading-[1.05] font-semibold tracking-tight">
            Your money,
            <br />
            <span className="text-terracotta">at a glance.</span>
          </h1>
          <p className="mt-4 hidden max-w-sm text-[16px] leading-relaxed text-ink-foreground/75 sm:block">
            Net worth, spending and budgets in one calm place. Log an expense in a couple of taps.
          </p>
        </div>

        {/* Decorative ledger line */}
        <svg aria-hidden viewBox="0 0 400 120" className="relative mt-8 hidden h-28 w-full max-w-lg lg:block" preserveAspectRatio="none">
          <defs>
            <linearGradient id="lg-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D98364" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#D98364" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0 100 C40 92 60 96 90 84 S150 70 180 72 240 50 270 46 330 30 400 18 V120 H0Z" fill="url(#lg-fill)" />
          <path d="M0 100 C40 92 60 96 90 84 S150 70 180 72 240 50 270 46 330 30 400 18" fill="none" stroke="#D98364" strokeWidth="2.5" />
          <circle cx="400" cy="18" r="5" fill="#D98364" />
        </svg>
      </section>

      {/* Form side */}
      <section className="flex items-start justify-center px-5 pt-8 pb-[calc(var(--sab)+2rem)] sm:px-10 lg:items-center lg:py-14">
        <div className="w-full max-w-sm">
          <h2 className="text-[28px] font-semibold tracking-tight">Welcome back</h2>
          <p className="mt-1 text-[15px] text-muted-foreground">Sign in to see your finances.</p>

          <div role="group" aria-label="Sign-in method" className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            {(['password', 'link'] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => {
                  setMode(m);
                  setError(null);
                  setSent(false);
                }}
                className={cn(
                  'min-h-11 rounded-lg text-[14px] font-medium transition-colors',
                  mode === m ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {m === 'password' ? 'Password' : 'Email link'}
              </button>
            ))}
          </div>

          {sent ? (
            <div role="status" className="mt-6 rounded-2xl border bg-card p-5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-sage/20 text-positive"><Mail className="size-5" /></span>
              <p className="mt-3 text-[15px] font-semibold">Check your inbox</p>
              <p className="mt-1 text-[14px] text-muted-foreground">
                We sent a sign-in link to <span className="font-medium text-foreground">{email}</span>. Open it on this device to continue.
              </p>
              <button type="button" onClick={() => setSent(false)} className="mt-3 min-h-11 text-[14px] font-medium text-terracotta-ink underline underline-offset-2">
                Use a different email
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4" noValidate={false}>
              <div className="space-y-1.5">
                <label htmlFor="email" className="text-[14px] font-medium">Email</label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  autoComplete="username"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'login-error' : undefined}
                  className="h-12 w-full rounded-xl border bg-card px-4 text-[16px] outline-none transition focus:border-ring focus:ring-[3px] focus:ring-ring/20"
                />
              </div>

              {mode === 'password' && (
                <div className="space-y-1.5">
                  <label htmlFor="password" className="text-[14px] font-medium">Password</label>
                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={show ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-invalid={!!error}
                      aria-describedby={error ? 'login-error' : undefined}
                      className="h-12 w-full rounded-xl border bg-card pr-12 pl-4 text-[16px] outline-none transition focus:border-ring focus:ring-[3px] focus:ring-ring/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShow((v) => !v)}
                      aria-label={show ? 'Hide password' : 'Show password'}
                      aria-pressed={show}
                      className="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
                    >
                      {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <p id="login-error" role="alert" className="rounded-xl bg-negative/10 px-3.5 py-2.5 text-[14px] font-medium text-negative">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-60"
              >
                {loading && <Loader2 className="size-4 animate-spin" />}
                {mode === 'password' ? (loading ? 'Signing in…' : 'Sign in') : loading ? 'Sending…' : 'Email me a sign-in link'}
              </button>
              {mode === 'link' && (
                <p className="text-[13px] text-muted-foreground">No password needed. The link works once and expires after a short while.</p>
              )}
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
