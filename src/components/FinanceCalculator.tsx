import { useId, useState } from "react";
import { site } from "../data/site";
import { monthlyPayment, parseAmount, validateFinance } from "../lib/finance";
import { formatNumber, formatPrice, formatPriceExact } from "../lib/format";

/**
 * Monthly-payment illustration for one car. It recalculates as the visitor types; nothing is sent.
 * The dealership is fictional and offers no finance, and the text says so next to the result.
 */
export function FinanceCalculator({ price }: { price: number }) {
  const uid = useId();
  const defaults = site.finance;
  const [deposit, setDeposit] = useState(String(Math.round(price * defaults.depositShare)));
  const [months, setMonths] = useState(defaults.months);
  const [rate, setRate] = useState(formatNumber(defaults.ratePercent));
  // An error appears once the visitor has left the field, then follows what they type.
  const [touched, setTouched] = useState<{ deposit?: boolean; ratePercent?: boolean }>({});

  const errors = validateFinance({ deposit, ratePercent: rate }, price);
  const valid = !errors.deposit && !errors.ratePercent;
  const depositValue = parseAmount(deposit) ?? 0;
  const result = valid ? monthlyPayment({ price, deposit: depositValue, months, ratePercent: parseAmount(rate) ?? 0 }) : null;
  const shown = { deposit: touched.deposit ? errors.deposit : undefined, ratePercent: touched.ratePercent ? errors.ratePercent : undefined };

  const rows: [string, string][] = result
    ? [
        ["Price", formatPrice(price)],
        ["Deposit", formatPrice(depositValue)],
        ["Amount financed", formatPrice(result.financed)],
        ["Interest", formatPriceExact(result.interest)],
        ["Total to pay", formatPriceExact(result.totalPayable)],
      ]
    : [];

  return (
    <div className="mt-6 grid gap-8 border-t border-ink/10 pt-6 md:grid-cols-2 md:gap-10">
      <div className="grid content-start gap-4">
        <div>
          <label className="field-label" htmlFor={`${uid}-deposit`}>Deposit (€)</label>
          <input
            id={`${uid}-deposit`}
            name="deposit"
            inputMode="numeric"
            autoComplete="off"
            className="field"
            value={deposit}
            onChange={(e) => setDeposit(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, deposit: true }))}
            aria-invalid={shown.deposit ? true : undefined}
            aria-describedby={`${uid}-deposit-hint${shown.deposit ? ` ${uid}-deposit-err` : ""}`}
          />
          <p id={`${uid}-deposit-hint`} className="mt-1.5 text-xs text-muted-ink">
            {errors.deposit ? `Between 0 and ${formatPrice(price)}.` : `${formatNumber(Math.round((depositValue / price) * 100))}% of the price.`}
          </p>
          {shown.deposit && <p id={`${uid}-deposit-err`} className="field-error">{shown.deposit}</p>}
        </div>
        <div className="grid grid-cols-2 gap-x-5">
          <div>
            <label className="field-label" htmlFor={`${uid}-months`}>Term</label>
            <select id={`${uid}-months`} name="months" className="field" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
              {defaults.terms.map((m) => (
                <option key={m} value={m}>{m} months</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor={`${uid}-rate`}>Yearly interest (%)</label>
            <input
              id={`${uid}-rate`}
              name="ratePercent"
              inputMode="decimal"
              autoComplete="off"
              className="field"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, ratePercent: true }))}
              aria-invalid={shown.ratePercent ? true : undefined}
              aria-describedby={shown.ratePercent ? `${uid}-rate-err` : undefined}
            />
          </div>
          {shown.ratePercent && <p id={`${uid}-rate-err`} className="field-error col-span-2">{shown.ratePercent}</p>}
        </div>
        <p className="text-xs text-muted-ink">
          The starting values are examples. Change them to the terms you have been offered elsewhere.
        </p>
      </div>

      <div className="bg-paper-2 p-6">
        <p className="text-sm text-muted-ink">Monthly payment</p>
        <p className="mt-1 font-display text-4xl font-medium tracking-tight sm:text-5xl">{result ? formatPriceExact(result.monthly) : "—"}</p>
        <p className="mt-1 text-sm text-muted-ink">
          {result ? (result.financed > 0 ? `${months} payments` : "The deposit covers the full price.") : "Correct the marked fields to see the amount."}
        </p>
        {/* Screen readers hear the new result after each change. */}
        <p className="sr-only" aria-live="polite">
          {result
            ? `Monthly payment ${formatPriceExact(result.monthly)} for ${months} months. Total to pay ${formatPriceExact(result.totalPayable)}.`
            : "The monthly payment cannot be shown until the marked fields are corrected."}
        </p>
        {rows.length > 0 && (
          <dl className="mt-5 border-t border-ink/10 text-[0.9375rem]">
            {rows.map(([k, val], i) => (
              <div key={k} className={`flex justify-between gap-6 border-b border-ink/10 py-3 ${i === rows.length - 1 ? "font-semibold" : ""}`}>
                <dt className={i === rows.length - 1 ? "" : "text-muted-ink"}>{k}</dt>
                <dd className="text-right tabular-nums">{val}</dd>
              </div>
            ))}
          </dl>
        )}
        <p className="mt-4 text-xs leading-relaxed text-muted-ink">
          <strong className="font-semibold text-ink">Illustration only, not a finance offer.</strong> {site.name} is a fictional dealership: it
          lends no money and works with no lender. The result is arithmetic on the numbers entered here, with equal monthly
          repayments and no fees or insurance.
        </p>
      </div>
    </div>
  );
}
