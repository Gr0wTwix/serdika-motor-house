import { site } from "../data/site";

/**
 * Monthly-payment illustration: a plain repayment loan with equal monthly payments.
 * It is arithmetic on the numbers the visitor enters, not a finance offer.
 */

export interface FinanceInput {
  /** Price of the car in EUR. */
  price: number;
  /** Paid up front, in EUR. */
  deposit: number;
  /** Number of monthly payments. */
  months: number;
  /** Yearly interest rate in percent, e.g. 7.9. */
  ratePercent: number;
}

export interface FinanceResult {
  /** Price minus deposit. */
  financed: number;
  /** One monthly payment, rounded to cents (the last one may differ by a few cents). */
  monthly: number;
  /** Everything paid on top of the amount financed. */
  interest: number;
  /** Deposit plus amount financed plus interest. */
  totalPayable: number;
}

const cents = (n: number) => Math.round(n * 100) / 100;
const finite = (n: number) => (Number.isFinite(n) ? n : 0);

export function monthlyPayment(input: FinanceInput): FinanceResult {
  const price = Math.max(0, finite(input.price));
  const deposit = Math.min(price, Math.max(0, finite(input.deposit)));
  const months = Math.max(0, Math.floor(finite(input.months)));
  const financed = cents(price - deposit);
  if (financed === 0 || months === 0) return { financed: 0, monthly: 0, interest: 0, totalPayable: price };

  const r = Math.max(0, finite(input.ratePercent)) / 100 / 12; // monthly rate
  const exact = r === 0 ? financed / months : (financed * r) / (1 - (1 + r) ** -months);
  // Totals come from the unrounded payment, as if the last instalment took up the rounding.
  // Otherwise 0% interest could show a few cents of "interest".
  const interest = Math.max(0, cents(exact * months - financed));
  return { financed, monthly: cents(exact), interest, totalPayable: cents(deposit + financed + interest) };
}

/** The example shown next to the price: the same calculation with the site's default assumptions. */
export function financeExample(price: number) {
  const { depositShare, months, ratePercent } = site.finance;
  const deposit = Math.round(price * depositShare);
  return { deposit, months, ratePercent, ...monthlyPayment({ price, deposit, months, ratePercent }) };
}

/** Reads a typed number: "7,9", "7.9", "29 000 €". Returns null when it is not a plain number. */
export function parseAmount(text: string): number | null {
  const t = text.replace(/[\s\u00a0€%]/g, "").replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

export type FinanceErrors = Partial<Record<"deposit" | "ratePercent", string>>;

/** Checks the two typed fields of the calculator (the term comes from a list). */
export function validateFinance(v: { deposit: string; ratePercent: string }, price: number): FinanceErrors {
  const errors: FinanceErrors = {};
  const deposit = parseAmount(v.deposit);
  if (deposit === null || deposit < 0) errors.deposit = "Enter a deposit in euros, 0 or more.";
  else if (deposit > price) errors.deposit = "The deposit cannot be more than the price of the car.";
  const rate = parseAmount(v.ratePercent);
  const max = site.finance.maxRatePercent;
  if (rate === null || rate < 0 || rate > max) errors.ratePercent = `Enter a yearly rate between 0 and ${max}, for example 7.9.`;
  return errors;
}
