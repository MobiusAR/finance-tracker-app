// Shared currency formatter. Use `decimals = 0` for large summary totals
// (net worth, assets, monthly spending) and the default 2 for line items
// (transactions, loans, subscriptions).

export function formatCurrency(
  value: number,
  currency: string = 'SGD',
  decimals: number = 2,
): string {
  return new Intl.NumberFormat('en-SG', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/** $1.2M, $84K, $950: for axes and tight labels (matches formatCurrency's en-SG "$"). */
export function formatCompact(value: number, currency: string = 'SGD'): string {
  const sign = value < 0 ? '-' : '';
  const v = Math.abs(value);
  const sym = currency === 'SGD' ? '$' : currency + ' ';
  if (v >= 1_000_000) return `${sign}${sym}${(v / 1_000_000).toFixed(v >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (v >= 10_000) return `${sign}${sym}${Math.round(v / 1000)}K`;
  if (v >= 1_000) return `${sign}${sym}${(v / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return `${sign}${sym}${Math.round(v)}`;
}

/** +S$1,234 / -S$1,234 with an explicit sign. */
export function formatSigned(value: number, currency: string = 'SGD', decimals: number = 0): string {
  const s = formatCurrency(Math.abs(value), currency, decimals);
  return value > 0 ? `+${s}` : value < 0 ? `-${s}` : s;
}

export function formatPercent(value: number, digits = 1): string {
  const v = Math.abs(value) < 0.05 && digits === 1 ? 0 : value;
  return `${v > 0 ? '+' : ''}${v.toFixed(digits)}%`;
}
