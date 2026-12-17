export const financeScopes = { personal: "/expenses", business: "/studio/finance" } as const;
export const financeDirections = { expense: "Expense", income: "Income" } as const;
export const financeCurrencies = { NGN: 2, USD: 2, GBP: 2, EUR: 2, CAD: 2, GHS: 2, KES: 2, ZAR: 2, JPY: 0 } as const;
export type FinanceScope = keyof typeof financeScopes;
export type FinanceCurrency = keyof typeof financeCurrencies;
export type FinanceDirection = keyof typeof financeDirections;

export function parseMinorUnits(value: string, currency: FinanceCurrency) {
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(value)) return null;
  const [integer, fraction = ""] = value.split(".");
  const precision = financeCurrencies[currency];
  if (fraction.length > precision) return null;
  const amount = BigInt(integer) * BigInt(10) ** BigInt(precision) + BigInt(fraction.padEnd(precision, "0") || "0");
  return amount >= BigInt(1) && amount <= BigInt(999999999999) ? Number(amount) : null;
}

export function decimalAmount(amount: number | string | bigint, currency: FinanceCurrency) {
  const minor = BigInt(amount);
  const precision = financeCurrencies[currency];
  const magnitude = (minor < BigInt(0) ? -minor : minor).toString().padStart(precision + 1, "0");
  const display = precision ? magnitude.slice(0, -precision) + "." + magnitude.slice(-precision) : magnitude;
  return (minor < BigInt(0) ? "-" : "") + display;
}

export function monthRange(month: unknown, today: string) {
  const selected = typeof month === "string" && /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : today.slice(0, 7);
  const [year, monthNumber] = selected.split("-").map(Number);
  const end = new Date(0);
  end.setUTCFullYear(year, monthNumber, 0);
  return { month: selected, from: selected + "-01", through: selected + "-" + String(end.getUTCDate()).padStart(2, "0") };
}
