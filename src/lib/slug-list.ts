/**
 * A short list of vehicle slugs kept in browser storage: saved cars and the compare selection.
 * Nothing here touches the browser directly, so it can be tested in Node; the storage to use is
 * passed in. Storage that is missing, blocked or full is ignored: the list then lives in memory
 * for as long as the page is open.
 */

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type ToggleResult = "added" | "removed" | "full" | "invalid";

export interface SlugListOptions {
  key: string;
  /** Returns the storage to use, or null. May throw (browsers do when storage is blocked). */
  storage: () => StorageLike | null;
  /** Only entries that pass are kept, so a car that left the inventory drops out of the list. */
  isValid: (slug: string) => boolean;
  /** Longest list allowed; unlimited when left out. */
  max?: number;
}

/** Reads a stored list. Anything that is not a JSON array of known slugs is ignored. */
export function parseSlugList(raw: string | null, isValid: (slug: string) => boolean, max = Infinity): string[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const list: string[] = [];
  for (const item of parsed) {
    if (typeof item === "string" && isValid(item) && !list.includes(item) && list.length < max) list.push(item);
  }
  return list;
}

const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export function createSlugListStore({ key, storage, isValid, max = Infinity }: SlugListOptions) {
  const listeners = new Set<() => void>();
  let list: readonly string[] | null = null; // loaded on first use

  const read = (): string | null => {
    try {
      return storage()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  };
  const write = (next: readonly string[]) => {
    try {
      const s = storage();
      if (!s) return;
      if (next.length) s.setItem(key, JSON.stringify(next));
      else s.removeItem(key);
    } catch {
      // Blocked or full: keep the list in memory only.
    }
  };

  const get = (): readonly string[] => (list ??= parseSlugList(read(), isValid, max));
  /** Replaces the list if it differs; `persist` is false when the change came from storage itself. */
  const commit = (next: readonly string[], persist = true) => {
    if (same(get(), next)) return;
    list = next;
    if (persist) write(next);
    for (const cb of listeners) cb();
  };

  return {
    /** The current list. The same array is returned until the list changes. */
    get,
    has: (slug: string) => get().includes(slug),
    toggle(slug: string): ToggleResult {
      const current = get();
      if (current.includes(slug)) {
        commit(current.filter((s) => s !== slug));
        return "removed";
      }
      if (!isValid(slug)) return "invalid";
      if (current.length >= max) return "full";
      commit([...current, slug]);
      return "added";
    },
    remove: (slug: string) => commit(get().filter((s) => s !== slug)),
    set: (next: string[]) => commit(parseSlugList(JSON.stringify(next), isValid, max)),
    clear: () => commit([]),
    subscribe(cb: () => void) {
      listeners.add(cb);
      return () => void listeners.delete(cb);
    },
    /** Call with the new stored value when another tab changed it (the `storage` event). */
    sync: (raw: string | null) => commit(parseSlugList(raw, isValid, max), false),
  };
}

export type SlugListStore = ReturnType<typeof createSlugListStore>;
