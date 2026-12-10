import { useEffect, useRef, useState } from "react";
import type { Vehicle } from "../data/types";
import { getVehicle, vehicleTitle } from "../data/vehicles";
import { compare, saved, toggleCompare, useCompare, useCompareRefused, useSaved } from "../lib/buyer-stores";
import { COMPARE_MAX, compareHref } from "../lib/routes";
import { Check, Close, Heart } from "./Icons";
import { Img } from "./Img";

/**
 * Heart toggle. `overlay` sits on a photo; `button` is a labelled button for the vehicle page.
 * The name stays "Save …" and `aria-pressed` carries the state, so the label never contradicts it.
 */
export function SaveButton({ v, variant = "overlay", className = "" }: { v: Vehicle; variant?: "overlay" | "button"; className?: string }) {
  const on = useSaved().includes(v.slug);
  const common = { type: "button" as const, "aria-pressed": on, onClick: () => void saved.toggle(v.slug) };
  if (variant === "button") {
    return (
      <button {...common} aria-label={`Save ${vehicleTitle(v)}`} className={`btn btn-ghost-light min-h-11 px-4 text-sm ${className}`}>
        <Heart filled={on} /> Save
      </button>
    );
  }
  return (
    <button
      {...common}
      aria-label={`Save ${vehicleTitle(v)}`}
      className={`theme-dark grid size-11 place-items-center rounded-full bg-ink/60 text-paper backdrop-blur transition-colors hover:bg-ink/85 ${className}`}
    >
      <Heart filled={on} width={20} height={20} />
    </button>
  );
}

/** Compare toggle: a tick box with the word "Compare". `text` goes under a card, `button` on the vehicle page. */
export function CompareButton({ v, variant = "text", className = "" }: { v: Vehicle; variant?: "text" | "button"; className?: string }) {
  const on = useCompare().includes(v.slug);
  const box = (
    <span aria-hidden className={`grid size-4 shrink-0 place-items-center border transition-colors ${on ? "border-ink bg-ink text-paper" : "border-ink/55"}`}>
      {on && <Check width={12} height={12} strokeWidth={2.4} />}
    </span>
  );
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Compare ${vehicleTitle(v)}`}
      onClick={() => void toggleCompare(v.slug)}
      className={
        variant === "button"
          ? `btn btn-ghost-light min-h-11 px-4 text-sm ${className}`
          : `inline-flex min-h-11 items-center gap-2.5 text-sm font-semibold text-ink/80 transition-colors hover:text-ink ${className}`
      }
    >
      {box} Compare
    </button>
  );
}

/**
 * Bar docked at the bottom while at least one car is chosen. On the vehicle page it sits above the
 * phone enquiry bar: that page sets --dock-offset to the bar's height.
 */
export function CompareTray() {
  const slugs = useCompare();
  const refused = useCompareRefused();
  const [notice, setNotice] = useState(false);
  const seenRefused = useRef(refused);

  // Show the "up to three" message for a few seconds after a fourth car was refused
  // (only for a refusal that happens while the tray is on screen).
  useEffect(() => {
    if (refused === seenRefused.current) return;
    seenRefused.current = refused;
    setNotice(true);
    const timer = window.setTimeout(() => setNotice(false), 7000);
    return () => window.clearTimeout(timer);
  }, [refused]);
  // The message is out of date as soon as the selection changes.
  useEffect(() => setNotice(false), [slugs]);

  const cars = slugs.map((s) => getVehicle(s)).filter((v): v is Vehicle => !!v);
  if (cars.length === 0) return null;
  const n = cars.length;

  return (
    <section
      aria-label="Cars chosen to compare"
      className="tray-in theme-dark fixed inset-x-0 bottom-[var(--dock-offset,0px)] z-30 border-t border-white/15 bg-ink text-paper transition-[bottom] duration-300"
    >
      {notice && (
        <p className="border-b border-white/10 bg-surface-2 px-4 py-2.5 text-center text-sm">
          You can compare up to {COMPARE_MAX} cars. Remove one to add another.
        </p>
      )}
      <div className="container-wide flex min-h-[4.25rem] items-center gap-2 py-2 sm:gap-4">
        {/* Phones: small overlapping photos and a count. Wider screens: one chip per car with its own remove button. */}
        <ul className="flex min-w-0 flex-1 items-center sm:gap-2">
          {cars.map((v, i) => (
            <li key={v.slug} className={`flex items-center max-sm:shrink-0 sm:min-w-0 sm:rounded-full sm:bg-white/10 sm:pl-1 ${i > 0 ? "max-sm:-ml-3.5" : ""}`}>
              <span className="relative block size-8 shrink-0 overflow-hidden rounded-full bg-surface ring-2 ring-ink sm:size-9 sm:ring-0">
                <Img photo={v.photos[0]!} sizes="36px" maxWidth={480} alt="" />
              </span>
              <span className="ml-2.5 hidden truncate text-sm font-medium lg:inline">
                {v.make} {v.model}
              </span>
              <button
                type="button"
                className="hidden size-11 shrink-0 place-items-center rounded-full text-paper/80 hover:text-paper sm:grid"
                aria-label={`Remove ${vehicleTitle(v)} from the comparison`}
                onClick={() => compare.remove(v.slug)}
              >
                <Close width={14} height={14} />
              </button>
            </li>
          ))}
          <li className="ml-2 shrink-0 text-sm text-paper/75 sm:hidden">
            {n} of {COMPARE_MAX}
          </li>
        </ul>
        {n >= 2 ? (
          <a href={compareHref(slugs)} className="btn btn-silver min-h-11 shrink-0 px-5 text-sm">
            Compare<span className="max-sm:sr-only">&nbsp;{n} cars</span>
          </a>
        ) : (
          <p className="shrink-0 text-sm text-paper/75">Choose one more car</p>
        )}
        <button
          type="button"
          className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full text-sm font-semibold text-paper/80 hover:text-paper"
          aria-label="Clear the comparison"
          onClick={() => compare.clear()}
        >
          <span className="hidden link-underline sm:inline">Clear</span>
          <Close className="sm:hidden" />
        </button>
      </div>
      {/* Screen readers hear the count change, and the reason when a fourth car is refused. */}
      <p className="sr-only" role="status">
        {notice ? `You can compare up to ${COMPARE_MAX} cars. Remove one to add another.` : `${n} of ${COMPARE_MAX} cars chosen to compare.`}
      </p>
    </section>
  );
}
