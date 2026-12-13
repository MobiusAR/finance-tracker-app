// Data-visualisation colours, derived from the brand palette (terracotta,
// sage, midnight indigo, dusty blue, gold, rose). Each one is a CSS variable
// defined in globals.css with a light and a dark value, so charts follow the
// theme. SVG fill/stroke accept var() directly, which is how Recharts uses them.

export const DATA = {
  terracotta: 'var(--data-1)',
  sage: 'var(--data-2)',
  indigo: 'var(--data-3)',
  dusty: 'var(--data-4)',
  gold: 'var(--data-5)',
  rose: 'var(--data-6)',
} as const;

/** Ordered palette for series without a fixed meaning (sources, slices). */
export const DATA_SERIES = [DATA.terracotta, DATA.sage, DATA.indigo, DATA.gold, DATA.dusty, DATA.rose];

export const ASSET_TYPE_COLORS: Record<string, string> = {
  investment: DATA.sage,
  cpf: DATA.indigo,
  cash: DATA.gold,
  property: DATA.terracotta,
  liability: DATA.rose,
};

export const ASSET_TYPE_LABELS: Record<string, string> = {
  investment: 'Investments',
  cpf: 'CPF',
  cash: 'Cash',
  property: 'Property',
  liability: 'Debts',
};

export const DEFAULT_COLOR = 'var(--muted-foreground)';

/** Shades of the rose for debt slices, strongest first. */
export const LIABILITY_COLORS = [
  'var(--data-6)',
  'color-mix(in oklab, var(--data-6) 78%, var(--foreground))',
  'color-mix(in oklab, var(--data-6) 60%, var(--background))',
  'color-mix(in oklab, var(--data-6) 55%, var(--foreground))',
  'color-mix(in oklab, var(--data-6) 40%, var(--background))',
];

export const SOURCE_COLORS = DATA_SERIES;

export const TREND_COLORS = {
  netWorth: DATA.terracotta,
  assets: DATA.sage,
  liabilities: DATA.rose,
};

export const LOAN_STATUS_COLORS = {
  active: 'var(--terracotta-ink)',
  repaid: 'var(--sage-ink)',
};

export const TERRACOTTA = DATA.terracotta;

/** Chart chrome: axis text, gridlines. */
export const CHART = {
  axis: 'var(--data-axis)',
  grid: 'var(--data-grid)',
  font: 12,
};

export function assetTypeColor(type: string | undefined): string {
  return (type && ASSET_TYPE_COLORS[type]) || DEFAULT_COLOR;
}

/**
 * Category colours are user data, and a very dark one (e.g. navy) vanishes on
 * the dark theme. Swap those for a palette slot that has a light-on-dark shade.
 */
export function catColor(color?: string | null, fallback = 'var(--muted-foreground)'): string {
  if (!color) return fallback;
  const m = /^#?([0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return color;
  const n = parseInt(m[1], 16);
  const lin = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L < 0.05 ? 'var(--data-3)' : color;
}
