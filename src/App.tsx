import { useEffect, useState } from "react";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import {
  blank,
  daysLeft,
  load,
  normalizeLink,
  parseAmount,
  remove,
  save,
  sorted,
  STATUSES,
  totals,
  upsert,
  type Scholarship,
  type State,
  type Status,
} from "./lib/store";

type Screen = { name: "list" } | { name: "edit"; item: Scholarship; isNew: boolean } | { name: "about" };
type Filter = "all" | "todo" | "applied" | "won";

const FILTERS: { id: Filter; label: string; keep: (s: Status) => boolean }[] = [
  { id: "all", label: "All", keep: () => true },
  { id: "todo", label: "To do", keep: (s) => s === "idea" || s === "applying" },
  { id: "applied", label: "Applied", keep: (s) => s === "applied" || s === "won" || s === "no" },
  { id: "won", label: "Won", keep: (s) => s === "won" },
];

const tap = () => void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
const money = (n: number) => "$" + n.toLocaleString("en-US");
const statusLabel = (s: Status) => STATUSES.find((x) => x.id === s)?.label ?? s;

export default function App() {
  const [state, setState] = useState<State>(load);
  const [screen, setScreen] = useState<Screen>({ name: "list" });
  useEffect(() => {
    save(state);
  }, [state]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  const toList = () => setScreen({ name: "list" });

  switch (screen.name) {
    case "about":
      return <About back={toList} />;
    case "edit":
      return (
        <Edit
          item={screen.item}
          isNew={screen.isNew}
          cancel={toList}
          done={(item) => {
            setState((s) => upsert(s, item));
            toList();
          }}
          del={() => {
            setState((s) => remove(s, screen.item.id));
            toList();
          }}
        />
      );
    default:
      return (
        <List
          list={state.list}
          open={(item) => setScreen({ name: "edit", item, isNew: false })}
          add={() => setScreen({ name: "edit", item: blank(), isNew: true })}
          about={() => setScreen({ name: "about" })}
        />
      );
  }
}

function List(props: { list: Scholarship[]; open: (s: Scholarship) => void; add: () => void; about: () => void }) {
  const [filter, setFilter] = useState<Filter>("all");
  const keep = FILTERS.find((f) => f.id === filter)!.keep;
  const shown = sorted(props.list).filter((s) => keep(s.status));
  const t = totals(props.list);
  const [now] = useState(() => new Date());

  return (
    <main className="page">
      <header className="top">
        <div>
          <h1>Scholarship Seeker</h1>
          <p className="muted">Find it. Apply. Get paid to learn.</p>
        </div>
        <button className="icon" aria-label="About" onClick={props.about}>
          ⓘ
        </button>
      </header>

      <section className="stats">
        <div>
          <b>{t.count}</b>
          <span>saved</span>
        </div>
        <div>
          <b>{t.applied}</b>
          <span>applied</span>
        </div>
        <div>
          <b>{money(t.won)}</b>
          <span>won</span>
        </div>
      </section>

      <nav className="tabs">
        {FILTERS.map((f) => (
          <button key={f.id} className={f.id === filter ? "on" : ""} onClick={() => (tap(), setFilter(f.id))}>
            {f.label}
          </button>
        ))}
      </nav>

      {shown.length === 0 ? (
        <p className="empty">
          {props.list.length === 0 ? "No scholarships yet. Tap + to add your first one." : "Nothing here yet."}
        </p>
      ) : (
        <ul className="list">
          {shown.map((s) => {
            const d = daysLeft(s.deadline, now);
            const done = s.status === "won" || s.status === "no";
            return (
              <li key={s.id}>
                <button className="card" onClick={() => (tap(), props.open(s))}>
                  <div className="row">
                    <strong>{s.name || "Untitled"}</strong>
                    {s.amount > 0 && <span className="amount">{money(s.amount)}</span>}
                  </div>
                  <div className="row small">
                    <span className={`pill ${s.status}`}>{statusLabel(s.status)}</span>
                    {!done && d !== null && (
                      <span className={d < 0 ? "late" : d <= 14 ? "soon" : "muted"}>
                        {d < 0 ? "Deadline passed" : d === 0 ? "Due today" : `${d} day${d === 1 ? "" : "s"} left`}
                      </span>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <button className="fab" aria-label="Add scholarship" onClick={() => (tap(), props.add())}>
        +
      </button>
    </main>
  );
}

function Edit(props: {
  item: Scholarship;
  isNew: boolean;
  cancel: () => void;
  done: (s: Scholarship) => void;
  del: () => void;
}) {
  const [s, setS] = useState(props.item);
  const [amountText, setAmountText] = useState(props.item.amount ? String(props.item.amount) : "");
  const set = <K extends keyof Scholarship>(k: K, v: Scholarship[K]) => setS((x) => ({ ...x, [k]: v }));
  const canSave = s.name.trim().length > 0;

  return (
    <main className="page">
      <header className="top">
        <button className="link" onClick={props.cancel}>
          Cancel
        </button>
        <h2>{props.isNew ? "New scholarship" : "Edit"}</h2>
        <button className="link strong" disabled={!canSave} onClick={() => (tap(), props.done({ ...s, name: s.name.trim(), amount: parseAmount(amountText), link: normalizeLink(s.link) }))}>
          Save
        </button>
      </header>

      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <label>
          Name
          <input value={s.name} placeholder="e.g. Nursing Excellence Award" onChange={(e) => set("name", e.target.value)} autoFocus={props.isNew} />
        </label>
        <div className="two">
          <label>
            Amount ($)
            <input
              inputMode="decimal"
              value={amountText}
              placeholder="1000"
              onChange={(e) => setAmountText(e.target.value)}
            />
          </label>
          <label>
            Deadline
            <input type="date" value={s.deadline} onChange={(e) => set("deadline", e.target.value)} />
          </label>
        </div>
        <label>
          Link
          <input type="url" value={s.link} placeholder="https://" onChange={(e) => set("link", e.target.value.trim())} />
        </label>
        {s.link && (
          <a className="open" href={normalizeLink(s.link)} target="_blank" rel="noreferrer">
            Open website ↗
          </a>
        )}
        <fieldset>
          <legend>Status</legend>
          <div className="chips">
            {STATUSES.map((st) => (
              <button type="button" key={st.id} className={`pill ${st.id} ${s.status === st.id ? "on" : ""}`} onClick={() => (tap(), set("status", st.id))}>
                {st.label}
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          Notes
          <textarea rows={4} value={s.notes} placeholder="Essay prompt, who to ask for a letter, etc." onChange={(e) => set("notes", e.target.value)} />
        </label>
      </form>

      {!props.isNew && (
        <button className="danger" onClick={() => confirm("Delete this scholarship?") && props.del()}>
          Delete
        </button>
      )}
    </main>
  );
}

function About({ back }: { back: () => void }) {
  return (
    <main className="page">
      <header className="top">
        <button className="link" onClick={back}>
          ‹ Back
        </button>
      </header>
      <h2>About</h2>
      <p>Scholarship Seeker keeps track of scholarships you want to apply for: how much, when they are due, and where you are with each one.</p>
      <p>Built by Violet with her dad. Everything stays on this device. No account, no tracking.</p>
      <p className="muted">Version {__APP_VERSION__}</p>
    </main>
  );
}
