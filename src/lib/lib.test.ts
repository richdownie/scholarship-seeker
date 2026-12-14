import { describe, expect, it } from "vitest";
import { blank, daysLeft, empty, load, normalizeLink, parseAmount, remove, sorted, totals, upsert, type Scholarship } from "./store";

const s = (over: Partial<Scholarship>): Scholarship => ({ ...blank(), ...over });

describe("daysLeft", () => {
  const now = new Date(2026, 11, 7, 15, 30);
  it("counts whole days", () => expect(daysLeft("2026-12-10", now)).toBe(3));
  it("is 0 on the day", () => expect(daysLeft("2026-12-07", now)).toBe(0));
  it("goes negative after", () => expect(daysLeft("2026-12-01", now)).toBe(-6));
  it("is null with no date", () => expect(daysLeft("", now)).toBeNull());
});

describe("sorted", () => {
  it("puts soonest first, no date next, finished last", () => {
    const list = [
      s({ name: "Won one", deadline: "2026-01-01", status: "won" }),
      s({ name: "No date" }),
      s({ name: "Later", deadline: "2027-03-01" }),
      s({ name: "Soon", deadline: "2027-01-15" }),
    ];
    expect(sorted(list).map((x) => x.name)).toEqual(["Soon", "Later", "No date", "Won one"]);
  });
});

describe("totals", () => {
  it("adds up won dollars and applied count", () => {
    const t = totals([s({ status: "won", amount: 500 }), s({ status: "applied", amount: 1000 }), s({})]);
    expect(t).toEqual({ count: 3, applied: 2, won: 500 });
  });
});

describe("upsert and remove", () => {
  it("adds, edits, and deletes", () => {
    const a = s({ name: "A" });
    let st = upsert(empty, a);
    st = upsert(st, { ...a, name: "A2" });
    expect(st.list.map((x) => x.name)).toEqual(["A2"]);
    expect(remove(st, a.id).list).toEqual([]);
  });
});

describe("parseAmount", () => {
  it("keeps the decimal point", () => expect(parseAmount("500.00")).toBe(500));
  it("ignores $ and commas", () => expect(parseAmount("$1,250")).toBe(1250));
  it("is 0 for junk", () => expect(parseAmount("abc")).toBe(0));
});

describe("normalizeLink", () => {
  it("adds https://", () => expect(normalizeLink("example.org/apply")).toBe("https://example.org/apply"));
  it("leaves full links alone", () => expect(normalizeLink("http://x.org")).toBe("http://x.org"));
  it("stays empty", () => expect(normalizeLink("  ")).toBe(""));
});

describe("load", () => {
  const store = new Map<string, string>();
  globalThis.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  } as Storage;
  it("seeds samples on first launch", () => {
    store.clear();
    expect(load().list.length).toBeGreaterThan(0);
  });
  it("survives a corrupted save", () => {
    store.set("scholarshipseeker.v1", JSON.stringify({ list: "oops" }));
    expect(load()).toEqual({ list: [] });
  });
  it("keeps an emptied list empty", () => {
    store.set("scholarshipseeker.v1", JSON.stringify({ list: [] }));
    expect(load().list).toEqual([]);
  });
});
