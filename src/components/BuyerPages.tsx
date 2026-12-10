import { useEffect, useId, useMemo, useState } from "react";
import { site } from "../data/site";
import type { Vehicle } from "../data/types";
import { getVehicle, vehicleTitle } from "../data/vehicles";
import { compare, useSaved } from "../lib/buyer-stores";
import { compareRows } from "../lib/compare";
import { inventoryReturnHref, replaceSearch, usePageMeta, vehicleHref } from "../lib/router";
import { COMPARE_MAX, compareHref, parseCompare } from "../lib/routes";
import { Img } from "./Img";
import { useInquiry } from "./Inquiry";
import { VehicleCard } from "./VehicleCard";

const isVehicle = (slug: string) => !!getVehicle(slug);
const known = (slugs: readonly string[]) => slugs.map((s) => getVehicle(s)).filter((v): v is Vehicle => !!v);

/** Cars the visitor saved with the heart. The list lives in their browser. */
export function SavedPage() {
  const cars = known(useSaved());
  usePageMeta(`Saved cars | ${site.name} (demo)`, `Cars you saved while browsing ${site.name}. The list is kept in this browser only.`);
  return (
    <main id="main" className="theme-light bg-paper pb-24 pt-[4.5rem] text-ink lg:pb-36 lg:pt-20">
      <div className="container-wide pt-6 lg:pt-10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div>
            <p className="eyebrow text-muted-ink">Your shortlist</p>
            <h1 className="h-section mt-2">Saved cars</h1>
          </div>
          <p className="max-w-md text-sm text-muted-ink">
            Kept in this browser only: nothing is sent to us, and the list is not shared with your other devices.
          </p>
        </div>

        {/* Says how many are left after a car is removed here. */}
        <p className="mt-6 border-t border-ink/10 pt-5 text-sm text-muted-ink" role="status">
          <strong className="font-semibold text-ink">{cars.length}</strong> saved {cars.length === 1 ? "car" : "cars"}
        </p>

        {cars.length > 0 ? (
          <ul className="mt-5 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {cars.map((v) => (
              <li key={v.slug}>
                <VehicleCard v={v} sizes="(min-width: 1024px) 31vw, (min-width: 640px) 48vw, 100vw" />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-5 grid place-items-start gap-5 border border-ink/10 px-6 py-14 sm:px-12">
            <h2 className="h-card">No saved cars yet</h2>
            <p className="max-w-lg text-muted-ink">Select the heart on any car to keep it here while you decide.</p>
            <a href={inventoryReturnHref()} className="btn btn-ink">Browse the inventory</a>
          </div>
        )}
      </div>
    </main>
  );
}

/** Two or three cars side by side. The cars are named in the address, so the page can be shared. */
export function ComparePage({ search }: { search: string }) {
  const uid = useId();
  const openInquiry = useInquiry();
  const slugs = useMemo(() => parseCompare(search, isVehicle), [search]);
  const cars = known(slugs);
  const rows = useMemo(() => compareRows(known(slugs)), [slugs]);
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  usePageMeta(`Compare cars | ${site.name} (demo)`, `Compare up to ${COMPARE_MAX} cars from ${site.name} side by side: price, year, mileage, power and more.`);

  // Opened without cars in the address: show what the visitor has already chosen.
  useEffect(() => {
    if (parseCompare(window.location.search, isVehicle).length === 0 && compare.get().length > 0) {
      replaceSearch(compareHref(compare.get()).slice(1));
    }
  }, []);
  // Otherwise the address decides, so a shared link also fills the selection.
  useEffect(() => {
    if (slugs.length > 0) compare.set(slugs);
  }, [slugs]);

  const remove = (slug: string) => {
    compare.set(slugs.filter((s) => s !== slug));
    replaceSearch(compareHref(slugs.filter((s) => s !== slug)).slice(1));
  };

  const differing = rows.filter((r) => r.differs).length;
  const shownRows = onlyDifferences ? rows.filter((r) => r.differs) : rows;
  // Phones: two cars fit the screen; three scroll sideways under a fixed first column.
  // Wide screens: columns stop growing, so two cars do not become two posters.
  const tableSize = { minWidth: `${5.5 + cars.length * 7.75}rem`, maxWidth: `${11 + cars.length * 23}rem` };

  return (
    <main id="main" className="theme-light bg-paper pb-24 pt-[4.5rem] text-ink lg:pb-36 lg:pt-20">
      <div className="container-wide pt-6 lg:pt-10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div>
            <p className="eyebrow text-muted-ink">Side by side</p>
            <h1 id={`${uid}-title`} className="h-section mt-2">Compare cars</h1>
          </div>
          <p className="max-w-md text-sm text-muted-ink">
            Sample cars with illustrative prices. Specifications are representative of each model generation.
          </p>
        </div>

        {cars.length === 0 ? (
          <div className="mt-6 grid place-items-start gap-5 border border-ink/10 px-6 py-14 sm:px-12">
            <h2 className="h-card">No cars chosen yet</h2>
            <p className="max-w-lg text-muted-ink">
              Select Compare on two or three cars. A bar at the bottom of the screen then opens the comparison.
            </p>
            <a href={inventoryReturnHref()} className="btn btn-ink">Browse the inventory</a>
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-ink/10 pt-3">
              <p className="text-sm text-muted-ink" role="status">
                {cars.length === 1
                  ? "Choose at least one more car to compare."
                  : differing === 0
                    ? "These cars match on every fact listed."
                    : `Rows in bold differ between these cars (${differing} of ${rows.length}).`}
              </p>
              {cars.length > 1 && differing > 0 && (
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
                  <input type="checkbox" className="size-5 accent-ink" checked={onlyDifferences} onChange={(e) => setOnlyDifferences(e.target.checked)} />
                  Show differences only
                </label>
              )}
            </div>

            {/* Focusable so the table can be scrolled sideways with the keyboard. No side padding here:
                the first column is pinned to this box's edge, and padding would let cells show beside it. */}
            <div role="region" aria-labelledby={`${uid}-title`} tabIndex={0} className="mt-2 overflow-x-auto">
              <table className="w-full table-fixed border-collapse text-[0.9375rem]" style={tableSize}>
                <colgroup>
                  <col className="w-[5.5rem] sm:w-44" />
                  {cars.map((v) => (
                    <col key={v.slug} />
                  ))}
                </colgroup>
                <thead>
                  <tr>
                    <td className="sticky left-0 z-10 bg-paper" />
                    {cars.map((v) => (
                      <th key={v.slug} scope="col" className="pb-4 pl-4 text-left align-top font-normal">
                        <a href={vehicleHref(v.slug)} className="group block">
                          <span className="zoom-frame relative block aspect-[16/10] bg-paper-2">
                            <Img photo={v.photos[0]!} sizes="(min-width: 1024px) 28vw, (min-width: 640px) 40vw, 124px" maxWidth={1080} alt="" />
                          </span>
                          <span className="eyebrow mt-4 block text-muted-ink max-sm:text-[0.6875rem] max-sm:tracking-[0.14em]">{v.make}</span>
                          <span className="mt-1 block font-display text-base font-medium leading-tight tracking-tight sm:text-xl lg:text-2xl">
                            {v.model}
                            {v.variant && <span className="text-muted-ink"> {v.variant}</span>}
                          </span>
                        </a>
                        <button
                          type="button"
                          className="min-h-11 text-sm font-semibold text-ink/80 link-underline hover:text-ink"
                          aria-label={`Remove ${vehicleTitle(v)} from the comparison`}
                          onClick={() => remove(v.slug)}
                        >
                          Remove
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shownRows.map((r) => (
                    <tr key={r.label} className="border-t border-ink/10">
                      <th scope="row" className="sticky left-0 z-10 bg-paper py-4 pr-2 text-left align-top text-sm font-normal text-muted-ink">
                        {r.label}
                      </th>
                      {r.values.map((value, i) => (
                        <td key={cars[i]!.slug} className={`py-4 pl-4 align-top ${r.differs ? "font-semibold text-ink" : "text-muted-ink"}`}>
                          {value}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-ink/10">
                    <th scope="row" className="sticky left-0 z-10 bg-paper py-5 pr-2 text-left align-top text-sm font-normal text-muted-ink">
                      Next step
                    </th>
                    {cars.map((v) => (
                      <td key={v.slug} className="py-4 pl-4 align-top">
                        <button
                          type="button"
                          className="btn btn-ink min-h-11 px-4 text-sm"
                          aria-label={`Enquire about ${vehicleTitle(v)}`}
                          onClick={() => openInquiry({ mode: "vehicle", vehicleSlug: v.slug })}
                        >
                          Enquire
                        </button>
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>

            {cars.length < COMPARE_MAX && (
              <p className="mt-8 text-sm text-muted-ink">
                <a href={inventoryReturnHref()} className="link-underline -my-3 inline-block py-3 font-semibold text-ink">
                  Add another car from the inventory
                </a>{" "}
                (up to {COMPARE_MAX}).
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
