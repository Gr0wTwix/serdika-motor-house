// The gallery must describe the photo to screen readers at every screen width.
// Rendered to static HTML: this checks the markup, a browser check covers the behaviour.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Lightbox } from "../src/components/Lightbox";
import type { Photo } from "../src/data/types";

const photos: Photo[] = [
  { id: "photo-a", alt: "White coupe in front of mountains", ratio: 1.5 },
  { id: "photo-b", alt: "Black leather seats and a manual gear lever", ratio: 1.5 },
];
const render = (index: number | null) =>
  renderToStaticMarkup(<Lightbox photos={photos} index={index} onIndex={() => {}} onClose={() => {}} label="Test car" />);

describe("Lightbox", () => {
  it("announces the photo description with the counter, without hiding it on small screens", () => {
    const html = render(1);
    const live = /<p[^>]*aria-live="polite"[^>]*>(.*?)<\/p>/.exec(html)?.[1] ?? "";
    expect(live).toContain("Black leather seats and a manual gear lever");
    const caption = /<span class="([^"]*)">Black leather seats and a manual gear lever<\/span>/.exec(live)?.[1] ?? "";
    // `hidden` (display: none) removes text from the accessibility tree; `sr-only` keeps it.
    expect(caption.split(/\s+/)).not.toContain("hidden");
    expect(caption.split(/\s+/)).toContain("sr-only");
  });

  it("names the photo in the zoom button, whose label replaces the image's own alt text", () => {
    expect(render(0)).toMatch(/<button[^>]*aria-label="Zoom in: White coupe in front of mountains"/);
  });

  it("renders nothing inside the dialog while closed", () => {
    expect(render(null)).not.toContain("<img");
  });
});
