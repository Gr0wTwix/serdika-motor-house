// Markup of the enquiry dialog (static render of its default state, the visit form).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InquiryProvider } from "../src/components/Inquiry";

const html = renderToStaticMarkup(
  <InquiryProvider>
    <span />
  </InquiryProvider>,
);
const attr = (tag: string, name: string) => new RegExp(`<${tag}\\b[^>]*\\bname="${name}"[^>]*>`).exec(html)?.[0] ?? "";

describe("visit form", () => {
  it("offers every slot before a date is chosen", () => {
    const options = [...html.matchAll(/<option value="(\d\d:\d\d)"/g)].map((m) => m[1]);
    expect(options).toEqual(["09:30", "11:00", "13:30", "15:00", "16:30"]);
  });

  it("ties the time field to a polite live region, where the chosen day's hours are announced", () => {
    const hintId = /aria-describedby="([^"\s]+-time-hint)"/.exec(attr("select", "time"))?.[1];
    expect(hintId).toBeTruthy();
    expect(html).toMatch(new RegExp(`<p[^>]*id="${hintId}"[^>]*aria-live="polite"|<p[^>]*aria-live="polite"[^>]*id="${hintId}"`));
  });

  it("labels every field", () => {
    for (const [tag, name] of [["select", "vehicle"], ["input", "name"], ["input", "email"], ["input", "phone"], ["input", "date"], ["select", "time"], ["textarea", "message"]] as const) {
      const id = /\bid="([^"]+)"/.exec(attr(tag, name))?.[1];
      expect(id, name).toBeTruthy();
      expect(html, name).toContain(`<label class="field-label" for="${id}"`);
    }
  });
});
