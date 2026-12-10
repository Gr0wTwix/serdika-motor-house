// The monthly-payment illustration on the vehicle page.
import { describe, expect, it } from "vitest";
import { site } from "../src/data/site";
import { financeExample, monthlyPayment, parseAmount, validateFinance } from "../src/lib/finance";

describe("monthlyPayment", () => {
  it("uses the standard repayment formula (equal monthly payments)", () => {
    // 100 000 over 60 months at 6% a year: 1 933.28 a month (textbook annuity value).
    const r = monthlyPayment({ price: 120000, deposit: 20000, months: 60, ratePercent: 6 });
    expect(r.financed).toBe(100000);
    expect(r.monthly).toBe(1933.28);
    expect(r.interest).toBe(15996.81);
    expect(r.totalPayable).toBe(135996.81);
  });

  it("divides evenly at 0% interest", () => {
    const r = monthlyPayment({ price: 60000, deposit: 0, months: 48, ratePercent: 0 });
    expect(r.monthly).toBe(1250);
    expect(r.interest).toBe(0);
    expect(r.totalPayable).toBe(60000);
  });

  it("rounds the monthly amount to cents without letting the rounding leak into the totals", () => {
    // 10 000 over 3 months is 3 333.33 a month; the last payment takes up the missing cent.
    const r = monthlyPayment({ price: 10000, deposit: 0, months: 3, ratePercent: 0 });
    expect(r.monthly).toBe(3333.33);
    expect(r.totalPayable).toBe(10000);
    expect(r.interest).toBe(0);
    const odd = monthlyPayment({ price: 145000, deposit: 50000, months: 36, ratePercent: 0 });
    expect(odd.monthly).toBe(2638.89);
    expect(odd.totalPayable).toBe(145000);
    expect(odd.interest).toBe(0);
  });

  it("always adds up: deposit + amount financed + interest = total to pay", () => {
    for (const months of [12, 36, 60, 84])
      for (const ratePercent of [0, 3.5, 7.9, 30])
        for (const deposit of [0, 12345, 29000]) {
          const r = monthlyPayment({ price: 145000, deposit, months, ratePercent });
          expect(Math.round((deposit + r.financed + r.interest) * 100), `${months}/${ratePercent}/${deposit}`).toBe(Math.round(r.totalPayable * 100));
          expect(Math.abs(r.monthly * months - (r.financed + r.interest))).toBeLessThan(months * 0.005 + 0.001);
        }
  });

  it("finances nothing when the deposit covers the price", () => {
    for (const deposit of [50000, 80000]) {
      const r = monthlyPayment({ price: 50000, deposit, months: 60, ratePercent: 7.9 });
      expect(r).toEqual({ financed: 0, monthly: 0, interest: 0, totalPayable: 50000 });
    }
  });

  it("treats a negative deposit as no deposit", () => {
    expect(monthlyPayment({ price: 50000, deposit: -500, months: 50, ratePercent: 0 }).financed).toBe(50000);
  });

  it("costs more in total, and less per month, over a longer term", () => {
    const short = monthlyPayment({ price: 80000, deposit: 16000, months: 36, ratePercent: 7.9 });
    const long = monthlyPayment({ price: 80000, deposit: 16000, months: 84, ratePercent: 7.9 });
    expect(long.monthly).toBeLessThan(short.monthly);
    expect(long.totalPayable).toBeGreaterThan(short.totalPayable);
  });

  it("never returns NaN or Infinity for odd input", () => {
    for (const input of [
      { price: 0, deposit: 0, months: 60, ratePercent: 5 },
      { price: 50000, deposit: 0, months: 0, ratePercent: 5 },
      { price: 50000, deposit: 0, months: 60, ratePercent: Number.NaN },
      { price: Number.NaN, deposit: 0, months: 60, ratePercent: 5 },
    ])
      for (const value of Object.values(monthlyPayment(input))) expect(Number.isFinite(value)).toBe(true);
  });
});

describe("financeExample", () => {
  it("is the same calculation with the defaults from the site data", () => {
    const price = 145000;
    const { depositShare, months, ratePercent } = site.finance;
    expect(financeExample(price)).toEqual({
      deposit: Math.round(price * depositShare),
      months,
      ratePercent,
      ...monthlyPayment({ price, deposit: Math.round(price * depositShare), months, ratePercent }),
    });
  });

  it("offers the default term in the list of terms", () => {
    expect(site.finance.terms).toContain(site.finance.months);
  });
});

describe("parseAmount", () => {
  it("reads numbers typed with a comma or a dot, with spaces and a euro sign", () => {
    expect(parseAmount("7,9")).toBe(7.9);
    expect(parseAmount("7.9")).toBe(7.9);
    expect(parseAmount(" 29 000 € ")).toBe(29000);
    expect(parseAmount("29\u00a0000")).toBe(29000);
    expect(parseAmount("0")).toBe(0);
  });

  it("returns null for anything that is not a plain number", () => {
    for (const text of ["", "abc", "1e5", "--5", "1,2,3", "12.5.1", "€"]) expect(parseAmount(text), text).toBeNull();
  });
});

describe("validateFinance", () => {
  const ok = { deposit: "29000", ratePercent: "7,9" };

  it("accepts a deposit from zero up to the price and a rate from 0 to the limit", () => {
    expect(validateFinance(ok, 145000)).toEqual({});
    expect(validateFinance({ deposit: "0", ratePercent: "0" }, 145000)).toEqual({});
    expect(validateFinance({ deposit: "145000", ratePercent: String(site.finance.maxRatePercent) }, 145000)).toEqual({});
  });

  it("names the problem with the deposit", () => {
    expect(validateFinance({ ...ok, deposit: "" }, 145000).deposit).toMatch(/Enter a deposit/);
    expect(validateFinance({ ...ok, deposit: "-1" }, 145000).deposit).toMatch(/Enter a deposit/);
    expect(validateFinance({ ...ok, deposit: "145001" }, 145000).deposit).toMatch(/cannot be more than the price/);
  });

  it("names the problem with the rate", () => {
    expect(validateFinance({ ...ok, ratePercent: "" }, 145000).ratePercent).toMatch(/Enter a yearly rate/);
    expect(validateFinance({ ...ok, ratePercent: "x" }, 145000).ratePercent).toMatch(/Enter a yearly rate/);
    expect(validateFinance({ ...ok, ratePercent: "31" }, 145000).ratePercent).toMatch(/Enter a yearly rate/);
  });
});
