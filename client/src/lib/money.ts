export const FREE_SHIPPING_THRESHOLD_CENTAVOS = 150000;
export const DELIVERY_FEE_CENTAVOS = 8500;
export const LOW_STOCK_THRESHOLD = 5;

const wholeFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const decimalFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPhp(centavos: number, alwaysShowDecimals = false): string {
  const amount = centavos / 100;
  if (!alwaysShowDecimals && centavos % 100 === 0) {
    return wholeFormatter.format(amount);
  }
  return decimalFormatter.format(amount);
}

export function formatDateManila(iso: string | Date): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}
