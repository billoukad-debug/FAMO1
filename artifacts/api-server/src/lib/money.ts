// Currency math in integer cents to avoid floating-point drift.
// All inputs are decimal strings ("12.50") or numbers; output is always a
// 2-decimal string suitable for Drizzle numeric columns.

export function toCents(value: string | number): number {
  const n = typeof value === "number" ? value : Number.parseFloat(value);
  if (!Number.isFinite(n)) {
    throw new Error(`toCents: invalid numeric value "${value}"`);
  }
  return Math.round(n * 100);
}

export function fromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function multiplyMoney(amount: string | number, qty: string | number): number {
  const amountCents = toCents(amount);
  const qtyN = typeof qty === "number" ? qty : Number.parseFloat(qty);
  if (!Number.isFinite(qtyN)) {
    throw new Error(`multiplyMoney: invalid quantity "${qty}"`);
  }
  return Math.round(amountCents * qtyN);
}

export function applyVat(linesCents: number, vatRatePercent: string | number): number {
  const rate = typeof vatRatePercent === "number" ? vatRatePercent : Number.parseFloat(vatRatePercent);
  if (!Number.isFinite(rate)) {
    throw new Error(`applyVat: invalid vat rate "${vatRatePercent}"`);
  }
  return Math.round(linesCents * (rate / 100));
}
