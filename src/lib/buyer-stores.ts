import { useSyncExternalStore } from "react";
import { getVehicle } from "../data/vehicles";
import { COMPARE_MAX } from "./routes";
import { createSlugListStore, type StorageLike } from "./slug-list";

/**
 * Saved cars and the compare selection, kept in the visitor's own browser. No cookie, no network.
 * - Saved cars: localStorage, so they are still there on the next visit and in other tabs.
 * - Compare selection: sessionStorage, so it lasts for this tab only.
 */

const isVehicle = (slug: string) => !!getVehicle(slug);
// Reading the property throws in some privacy modes; the store catches that and stays in memory.
const browserStorage = (kind: "localStorage" | "sessionStorage") => (): StorageLike | null =>
  typeof window === "undefined" ? null : window[kind];

const SAVED_KEY = "serdika:saved-cars";
export const saved = createSlugListStore({ key: SAVED_KEY, storage: browserStorage("localStorage"), isValid: isVehicle });
export const compare = createSlugListStore({ key: "serdika:compare", storage: browserStorage("sessionStorage"), isValid: isVehicle, max: COMPARE_MAX });

// Another tab saved or removed a car (key is null when that tab cleared all storage).
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === SAVED_KEY) saved.sync(e.newValue);
    else if (e.key === null) saved.sync(null);
  });
}

export const useSaved = () => useSyncExternalStore(saved.subscribe, saved.get, saved.get);
export const useCompare = () => useSyncExternalStore(compare.subscribe, compare.get, compare.get);

/* A fourth car was refused: the tray shows why. Counted, so the same message can show again. */
let refused = 0;
const refusedListeners = new Set<() => void>();
const subscribeRefused = (cb: () => void) => {
  refusedListeners.add(cb);
  return () => void refusedListeners.delete(cb);
};
const refusedCount = () => refused;
export const useCompareRefused = () => useSyncExternalStore(subscribeRefused, refusedCount, refusedCount);

export function toggleCompare(slug: string) {
  const result = compare.toggle(slug);
  if (result === "full") {
    refused++;
    for (const cb of refusedListeners) cb();
  }
  return result;
}
