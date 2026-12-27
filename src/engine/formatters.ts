import type { DisplayUnit } from './types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatInr(
  amountInr: number | null | undefined,
  unit: DisplayUnit,
  options?: { showSign?: boolean; decimals?: number }
): string {
  if (amountInr === null || amountInr === undefined || Number.isNaN(amountInr)) {
    return '—';
  }
  const divisor = unit === 'crores' ? 1e7 : 1e5;
  const suffix = unit === 'crores' ? 'Cr' : 'L';
  const scaled = amountInr / divisor;
  const absScaled = Math.abs(scaled);
  const decimals =
    options?.decimals !== undefined
      ? options.decimals
      : unit === 'crores'
        ? absScaled >= 100
          ? 1
          : 2
        : absScaled >= 1000
          ? 1
          : absScaled >= 10
            ? 1
            : 2;

  const formatted = absScaled.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  if (scaled < 0) {
    return `-₹${formatted} ${suffix}`;
  }
  if (options?.showSign && scaled > 0) {
    return `+₹${formatted} ${suffix}`;
  }
  return `₹${formatted} ${suffix}`;
}

export function formatCompactInr(amountInr: number | null | undefined): string {
  if (amountInr === null || amountInr === undefined || Number.isNaN(amountInr)) {
    return '—';
  }
  const abs = Math.abs(amountInr);
  const sign = amountInr < 0 ? '-' : '';
  if (abs >= 1e7) {
    const cr = abs / 1e7;
    return `${sign}₹${cr.toLocaleString('en-IN', {
      minimumFractionDigits: cr >= 100 ? 1 : 2,
      maximumFractionDigits: cr >= 100 ? 1 : 2,
    })} Cr`;
  }
  if (abs >= 1e5) {
    const l = abs / 1e5;
    return `${sign}₹${l.toLocaleString('en-IN', {
      minimumFractionDigits: l >= 100 ? 1 : 2,
      maximumFractionDigits: l >= 100 ? 1 : 2,
    })} L`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
}

export function formatDateHuman(isoDate: string | null | undefined, fallback?: string): string {
  if (!isoDate) return fallback || 'Unknown date';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return fallback || isoDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11) return fallback || isoDate;
  return `${day} ${MONTHS[monthIdx]} ${year}`;
}

export function formatPercent(value: number | null | undefined, showSign = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const abs = Math.abs(value).toFixed(1);
  if (value < 0) return `-${abs}%`;
  if (showSign && value > 0) return `+${abs}%`;
  return `${abs}%`;
}

export function formatUnitLabel(rawUnit: string | null | undefined): string {
  if (!rawUnit) return '—';
  const lower = rawUnit.toLowerCase();
  if (lower === 'rupees' || lower === 'inr') return 'Rupees';
  if (lower === 'lakhs' || lower === 'lakh') return 'Lakhs';
  if (lower === 'crores' || lower === 'crore') return 'Crores';
  return rawUnit;
}
