export function fmtMoney(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n || 0);
}

export function fmtPct(x: number) {
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 2,
  }).format(x || 0);
}

// Backward-compatible aliases for existing imports elsewhere in repo.
export const formatCurrency = fmtMoney;

/**
 * Shared rounding/formatting helper for every calculator savings and
 * ending-value display on /calculator (sticky header, chart legend/summary,
 * calculation details, quick poll, and steady view) so every surface shows
 * the exact same whole-dollar figure.
 */
export function formatSavingsCurrency(value: number): string {
  return fmtMoney(Math.round(value || 0));
}

export function formatCompactCurrency(value: number): string {
  const amount = value || 0;
  const absAmount = Math.abs(amount);

  if (absAmount >= 1000000) {
    const millions = amount / 1000000;
    const formatted = Number.isInteger(millions)
      ? millions.toFixed(0)
      : millions.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
    return `$${formatted}M`;
  }

  if (absAmount >= 1000) {
    const thousands = amount / 1000;
    const formatted = Number.isInteger(thousands)
      ? thousands.toFixed(0)
      : thousands.toFixed(1).replace(/0+$/, "").replace(/\.$/, "");
    return `$${formatted}k`;
  }

  return formatCurrency(amount);
}

/**
 * Display helper: floor the value down to the nearest $1,000 before
 * formatting. Used for projection numbers on the marketing calculator
 * so we never round UP an "ending value" in a way that overstates the
 * result. The precise value still flows through buildFeeProjection and
 * the share URL — only the user-facing dollar strings are floored.
 */
export function formatCurrencyFloored(value: number): string {
  const floored = Math.floor((value || 0) / 1000) * 1000;
  return fmtMoney(floored);
}
