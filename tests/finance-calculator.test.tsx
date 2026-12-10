// Markup of the monthly-payment calculator in its starting state.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FinanceCalculator } from "../src/components/FinanceCalculator";
import { site } from "../src/data/site";
import { financeExample } from "../src/lib/finance";
import { formatPriceExact } from "../src/lib/format";

const PRICE = 145000;
const html = renderToStaticMarkup(<FinanceCalculator price={PRICE} />);
const field = (tag: string, name: string) => new RegExp(`<${tag}\\b[^>]*\\bname="${name}"[^>]*>`).exec(html)?.[0] ?? "";

describe("FinanceCalculator", () => {
  it("starts with the default assumptions from the site data", () => {
    expect(field("input", "deposit")).toContain(`value="${Math.round(PRICE * site.finance.depositShare)}"`);
    expect(html).toMatch(new RegExp(`<option value="${site.finance.months}" selected=""`));
    expect(html.match(/<option value="\d+"/g)).toHaveLength(site.finance.terms.length);
  });

  it("shows the same monthly amount as the example next to the price", () => {
    expect(html).toContain(formatPriceExact(financeExample(PRICE).monthly));
  });

  it("labels every field and says the result in a polite live region", () => {
    for (const [tag, name] of [["input", "deposit"], ["select", "months"], ["input", "ratePercent"]] as const) {
      const id = /\bid="([^"]+)"/.exec(field(tag, name))?.[1];
      expect(id, name).toBeTruthy();
      expect(html, name).toContain(`for="${id}"`);
    }
    const live = /<p[^>]*aria-live="polite"[^>]*>(.*?)<\/p>/.exec(html)?.[1] ?? "";
    expect(live).toContain(formatPriceExact(financeExample(PRICE).monthly));
  });

  it("says plainly that it is an illustration and not a finance offer", () => {
    expect(html).toMatch(/Illustration only, not a finance offer/);
    expect(html).toMatch(/fictional dealership/);
  });

  it("names no lender and makes no APR claim", () => {
    expect(html).not.toMatch(/\bAPR\b|representative|approved|guaranteed|lowest/i);
  });
});
