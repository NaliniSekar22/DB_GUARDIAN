export const money = (n: number) =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

export const moneyPrecise = (n: number) =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function scoreColor(score: number): string {
  if (score >= 75) return 'var(--red)';
  if (score >= 60) return 'var(--amber)';
  return 'var(--green)';
}
