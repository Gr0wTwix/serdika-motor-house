// The small list store behind saved cars and the compare selection.
import { describe, expect, it } from "vitest";
import { createSlugListStore, parseSlugList, type StorageLike } from "../src/lib/slug-list";

const known = (slug: string) => ["a", "b", "c", "d"].includes(slug);

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const storage: StorageLike = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
  return { storage, data };
}
const brokenStorage: StorageLike = {
  getItem: () => { throw new Error("SecurityError"); },
  setItem: () => { throw new Error("QuotaExceededError"); },
  removeItem: () => { throw new Error("SecurityError"); },
};

describe("parseSlugList", () => {
  it("reads a JSON array of known slugs", () => {
    expect(parseSlugList('["a","b"]', known)).toEqual(["a", "b"]);
  });

  it("is empty for nothing, broken JSON or the wrong shape", () => {
    for (const raw of [null, "", "not json", "{}", '"a"', "42", "null", '{"0":"a"}']) expect(parseSlugList(raw, known), String(raw)).toEqual([]);
  });

  it("drops unknown entries, non-strings and repeats, and keeps the order", () => {
    expect(parseSlugList('["c","zzz",5,null,"a","c",{"x":1}]', known)).toEqual(["c", "a"]);
  });

  it("keeps at most the allowed number", () => {
    expect(parseSlugList('["a","b","c","d"]', known, 3)).toEqual(["a", "b", "c"]);
  });
});

describe("createSlugListStore", () => {
  const make = (storage: StorageLike | null, max?: number) => createSlugListStore({ key: "test:list", storage: () => storage, isValid: known, max });

  it("starts with what is stored", () => {
    const { storage } = fakeStorage({ "test:list": '["b","a"]' });
    expect(make(storage).get()).toEqual(["b", "a"]);
  });

  it("adds on the first toggle, removes on the second, and stores each change", () => {
    const { storage, data } = fakeStorage();
    const store = make(storage);
    expect(store.toggle("a")).toBe("added");
    expect(store.toggle("b")).toBe("added");
    expect(store.get()).toEqual(["a", "b"]);
    expect(data.get("test:list")).toBe('["a","b"]');
    expect(store.toggle("a")).toBe("removed");
    expect(store.get()).toEqual(["b"]);
    expect(store.has("b")).toBe(true);
    expect(store.has("a")).toBe(false);
    expect(data.get("test:list")).toBe('["b"]');
  });

  it("refuses an entry it does not know", () => {
    const store = make(fakeStorage().storage);
    expect(store.toggle("zzz")).toBe("invalid");
    expect(store.get()).toEqual([]);
  });

  it("refuses one more than the limit and leaves the list alone, but still lets an entry be removed", () => {
    const store = make(fakeStorage().storage, 3);
    for (const slug of ["a", "b", "c"]) store.toggle(slug);
    expect(store.toggle("d")).toBe("full");
    expect(store.get()).toEqual(["a", "b", "c"]);
    expect(store.toggle("b")).toBe("removed");
    expect(store.toggle("d")).toBe("added");
    expect(store.get()).toEqual(["a", "c", "d"]);
  });

  it("tells subscribers about changes only, and stops after unsubscribing", () => {
    const store = make(fakeStorage().storage, 1);
    let calls = 0;
    const off = store.subscribe(() => calls++);
    store.toggle("a");
    expect(calls).toBe(1);
    store.toggle("b"); // full: nothing changed
    store.remove("c"); // not in the list
    expect(calls).toBe(1);
    store.clear();
    expect(calls).toBe(2);
    store.clear(); // already empty
    expect(calls).toBe(2);
    off();
    store.toggle("a");
    expect(calls).toBe(2);
  });

  it("returns the same array until the list changes (React reads it on every render)", () => {
    const store = make(fakeStorage().storage);
    const first = store.get();
    expect(store.get()).toBe(first);
    store.toggle("a");
    const second = store.get();
    expect(second).not.toBe(first);
    expect(store.get()).toBe(second);
  });

  it("replaces the list with set(), using only known entries up to the limit", () => {
    const { storage, data } = fakeStorage();
    const store = make(storage, 3);
    store.set(["d", "zzz", "d", "c", "b", "a"]);
    expect(store.get()).toEqual(["d", "c", "b"]);
    expect(data.get("test:list")).toBe('["d","c","b"]');
  });

  it("removes the stored value when the list becomes empty", () => {
    const { storage, data } = fakeStorage({ "test:list": '["a"]' });
    make(storage).toggle("a");
    expect(data.has("test:list")).toBe(false);
  });

  it("follows a change made in another tab", () => {
    const store = make(fakeStorage({ "test:list": '["a"]' }).storage);
    let calls = 0;
    store.subscribe(() => calls++);
    store.sync('["a","c"]');
    expect(store.get()).toEqual(["a", "c"]);
    expect(calls).toBe(1);
    store.sync('["a","c"]'); // same content: no news
    expect(calls).toBe(1);
    store.sync(null); // cleared in the other tab
    expect(store.get()).toEqual([]);
    expect(calls).toBe(2);
  });

  it("keeps working in memory when storage is missing or throws", () => {
    for (const storage of [null, brokenStorage]) {
      const store = make(storage);
      expect(store.get()).toEqual([]);
      expect(store.toggle("a")).toBe("added");
      expect(store.get()).toEqual(["a"]);
      store.clear();
      expect(store.get()).toEqual([]);
    }
  });

  it("keeps working when reaching for storage itself throws (blocked by the browser)", () => {
    const store = createSlugListStore({ key: "k", storage: () => { throw new Error("SecurityError"); }, isValid: known });
    expect(store.toggle("a")).toBe("added");
    expect(store.get()).toEqual(["a"]);
  });
});
