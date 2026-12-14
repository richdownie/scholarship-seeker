export type Status = "idea" | "applying" | "applied" | "won" | "no";

export type Scholarship = {
  id: string;
  name: string;
  amount: number; // dollars, 0 if unknown
  deadline: string; // YYYY-MM-DD, or "" if unknown
  link: string;
  status: Status;
  notes: string;
};

export const STATUSES: { id: Status; label: string }[] = [
  { id: "idea", label: "Maybe" },
  { id: "applying", label: "Working on it" },
  { id: "applied", label: "Applied" },
  { id: "won", label: "Won" },
  { id: "no", label: "Not this time" },
];

export type State = { list: Scholarship[] };

const KEY = "scholarshipseeker.v1";
export const empty: State = { list: [] };

export function blank(): Scholarship {
  return { id: crypto.randomUUID(), name: "", amount: 0, deadline: "", link: "", status: "idea", notes: "" };
}

/** Whole days from today until the deadline. Negative means it has passed, null means no date. */
export function daysLeft(deadline: string, now: Date): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return null;
  const [y, m, d] = deadline.split("-").map(Number);
  const due = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}

/** Soonest deadline first, no-date ones at the end, finished ones (won / not this time) last. */
export function sorted(list: Scholarship[]): Scholarship[] {
  const done = (s: Scholarship) => s.status === "won" || s.status === "no";
  return [...list].sort((a, b) => {
    if (done(a) !== done(b)) return done(a) ? 1 : -1;
    if (!a.deadline !== !b.deadline) return a.deadline ? -1 : 1;
    return a.deadline.localeCompare(b.deadline) || a.name.localeCompare(b.name);
  });
}

export function totals(list: Scholarship[]) {
  return {
    count: list.length,
    applied: list.filter((s) => s.status === "applied" || s.status === "won" || s.status === "no").length,
    won: list.filter((s) => s.status === "won").reduce((sum, s) => sum + s.amount, 0),
  };
}

const isItem = (x: unknown): x is Scholarship =>
  typeof x === "object" && x !== null && typeof (x as Scholarship).id === "string" && typeof (x as Scholarship).name === "string";

/** Starter examples shown on first launch so the list is not blank. Delete any of them anytime. */
export function samples(): Scholarship[] {
  const note = "Sample to get you started. Check the website for this year's amount and deadline, or delete it.";
  return [
    { ...blank(), name: "Foundation of the National Student Nurses' Association", link: "https://www.forevernursing.org/", notes: note },
    { ...blank(), name: "HRSA Nurse Corps Scholarship", link: "https://bhw.hrsa.gov/funding/apply-scholarship/nurse-corps", notes: note },
  ];
}

/** Dollar amount from what was typed: "500.00" is 500, "$1,250" is 1250. */
export function parseAmount(text: string): number {
  const n = Number.parseFloat(text.replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

/** Adds https:// when a link was typed without it. */
export function normalizeLink(link: string): string {
  const t = link.trim();
  if (!t) return "";
  return /^[a-z][a-z\d+.-]*:/i.test(t) ? t : "https://" + t;
}

export function upsert(s: State, item: Scholarship): State {
  const exists = s.list.some((x) => x.id === item.id);
  return { list: exists ? s.list.map((x) => (x.id === item.id ? item : x)) : [...s.list, item] };
}

export function remove(s: State, id: string): State {
  return { list: s.list.filter((x) => x.id !== id) };
}

export function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return { list: samples() };
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.list) ? { list: parsed.list.filter(isItem) } : empty;
  } catch {
    return empty;
  }
}

export function save(s: State): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage full or blocked: the app still works, it just will not persist.
  }
}
