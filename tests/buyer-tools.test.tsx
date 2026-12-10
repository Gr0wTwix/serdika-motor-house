// Markup of the save and compare toggles and the compare tray (static render).
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it } from "vitest";
import { CompareButton, CompareTray, SaveButton } from "../src/components/BuyerTools";
import { getVehicle, vehicleTitle } from "../src/data/vehicles";
import { compare, saved, toggleCompare } from "../src/lib/buyer-stores";

const m3 = getVehicle("bmw-m3-2017")!;
const r8 = getVehicle("audi-r8-v10-2018")!;
const taycan = getVehicle("porsche-taycan-2022")!;
const rover = getVehicle("range-rover-2020")!;
const M3 = vehicleTitle(m3);
const tag = (html: string) => /^<button\b[^>]*>/.exec(html)?.[0] ?? "";

beforeEach(() => {
  saved.clear();
  compare.clear();
});

describe("SaveButton", () => {
  it.each(["overlay", "button"] as const)("%s: is a toggle named after the car, 44px tall, off by default", (variant) => {
    const button = tag(renderToStaticMarkup(<SaveButton v={m3} variant={variant} />));
    expect(button).toContain('type="button"');
    expect(button).toContain('aria-pressed="false"');
    expect(button).toContain(`aria-label="Save ${M3}"`);
    expect(button).toMatch(/\b(size-11|min-h-11)\b/);
  });

  it("keeps its name and flips aria-pressed once the car is saved", () => {
    saved.toggle(m3.slug);
    const html = renderToStaticMarkup(<SaveButton v={m3} />);
    expect(tag(html)).toContain('aria-pressed="true"');
    expect(tag(html)).toContain(`aria-label="Save ${M3}"`);
    expect(html).toContain('fill="currentColor"');
    expect(tag(renderToStaticMarkup(<SaveButton v={r8} />))).toContain('aria-pressed="false"');
  });
});

describe("CompareButton", () => {
  it.each(["text", "button"] as const)("%s: is a 44px toggle named after the car", (variant) => {
    const html = renderToStaticMarkup(<CompareButton v={m3} variant={variant} />);
    expect(tag(html)).toContain('aria-pressed="false"');
    expect(tag(html)).toContain(`aria-label="Compare ${M3}"`);
    expect(tag(html)).toContain("min-h-11");
    expect(html).toContain("Compare</button>"); // the visible word is part of the name
  });

  it("is pressed for a chosen car", () => {
    compare.toggle(m3.slug);
    expect(tag(renderToStaticMarkup(<CompareButton v={m3} />))).toContain('aria-pressed="true"');
  });
});

describe("CompareTray", () => {
  it("is not on the page while nothing is chosen", () => {
    expect(renderToStaticMarkup(<CompareTray />)).toBe("");
  });

  it("asks for one more car when only one is chosen", () => {
    compare.toggle(m3.slug);
    const html = renderToStaticMarkup(<CompareTray />);
    expect(html).toContain("Choose one more car");
    expect(html).not.toContain("page=compare");
    expect(html).toContain("1 of 3 cars chosen to compare.");
  });

  it("links to the comparison of the chosen cars, with a way to remove each and to clear all", () => {
    for (const v of [m3, r8, taycan]) compare.toggle(v.slug);
    const html = renderToStaticMarkup(<CompareTray />);
    expect(html).toContain('href="/?page=compare&amp;cars=bmw-m3-2017,audi-r8-v10-2018,porsche-taycan-2022"');
    expect(html.replace(/<!-- -->|<[^>]+>/g, "").replace(/\u00a0|&nbsp;/g, " ")).toContain("Compare 3 cars");
    expect(html.match(/aria-label="Remove [^"]+ from the comparison"/g)).toHaveLength(3);
    expect(html).toContain('aria-label="Clear the comparison"');
    expect(html).toMatch(/<p class="sr-only" role="status">3 of 3 cars chosen to compare\.<\/p>/);
  });

  it("refuses a fourth car and leaves the three in place", () => {
    for (const v of [m3, r8, taycan]) expect(toggleCompare(v.slug)).toBe("added");
    expect(toggleCompare(rover.slug)).toBe("full");
    expect(compare.get()).toEqual([m3.slug, r8.slug, taycan.slug]);
  });
});
