import { useState } from "react";
import Papa from "papaparse";
import { job } from "../shared/domain";
import { api, Dialog, Form, useOS, Row, words, fmt } from "./ui";
const keys = Object.keys(job.shape).filter(
  (k) => !["source", "postId", "archived"].includes(k),
);
export function Import({ item }: { item: Row }) {
  const { save } = useOS();
  return (
    <Dialog title={item.key ? "Edit opportunity" : "Add opportunity"}>
      <Form
        initial={item.facts}
        required="company title"
        fields={keys.join(" ")}
        submit={(v) =>
          item.key
            ? save("jobs/" + item.key, { facts: v }, "PATCH")
            : save("jobs", { rows: [v] })
        }
      />
    </Dialog>
  );
}
function Review({ data, reset }: { data: Row; reset: () => void }) {
  const { save, toast, go } = useOS(),
    [rows, set] = useState<Row[]>(data.rows),
    [ok, confirm] = useState(false);
  if (data.kind === "Irrelevant")
    return (
      <section>
        Possible advertisement or advice. No jobs created.
        <button onClick={reset}>Start over</button>
      </section>
    );
  const valid = rows.map((r) => job.safeParse(r));
  return (
    <section className="stack">
      <h2>Review · {data.kind}</h2>
      <p>
        Check all evidence. Multiple roles share a source. Enter role-specific
        requirements separately.
      </p>
      {rows.map((r, i) => (
        <details open={i === 0} key={i}>
          <summary>
            {i + 1}. {r.title || "Untitled"} ·{" "}
            {r.company || "Employer required"}
          </summary>
          <div className="fields">
            {keys.map((k) => (
              <label key={k} className={k === "description" ? "wide" : ""}>
                {words(k)}
                {k === "description" ? (
                  <textarea value={r[k] || ""} readOnly rows={5} />
                ) : (
                  <input
                    value={r[k] || ""}
                    onChange={(e) =>
                      set(
                        rows.map((a, n) =>
                          n === i ? { ...a, [k]: e.target.value } : a,
                        ),
                      )
                    }
                  />
                )}
              </label>
            ))}
          </div>
          <button onClick={() => set(rows.filter((_, n) => i !== n))}>
            Remove row
          </button>
        </details>
      ))}
      {valid.map(
        (r, i) =>
          !r.success && (
            <p className="red" key={i}>
              Row {i + 1} ·{" "}
              {r.error.issues
                .map((v) => v.path.join(".") + " " + v.message)
                .join(", ")}
            </p>
          ),
      )}
      <label>
        <input type="checkbox" checked={ok} onChange={() => confirm(!ok)} /> I
        verified the opening and have permission to save these details and
        designated contacts.
      </label>
      <div className="actions">
        <button onClick={reset}>Cancel</button>
        <button
          className="primary"
          disabled={!ok || !rows.length || valid.some((v) => !v.success)}
          onClick={async () => {
            const results = await save("jobs", { rows });
            if (results) {
              toast(
                results.filter((v: Row) => !v.duplicate).length +
                  " added · " +
                  results.filter((v: Row) => v.duplicate).length +
                  " duplicates",
              );
              go("Opportunities");
            }
          }}
        >
          Confirm import
        </button>
      </div>
    </section>
  );
}
function CSV({ review }: { review: (v: Row) => void }) {
  const [rows, set] = useState<Row[]>([]),
    [map, assign] = useState<Row>({}),
    [error, show] = useState("");
  return (
    <section className="stack">
      <h2>CSV import</h2>
      <a
        download="sample.csv"
        href="data:text/csv,company,title,location,skills%0ADemo%20Works,Analyst,Pune,SQL"
      >
        Download sample
      </a>
      <input
        type="file"
        accept=".csv"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          if (file.size > 500000 || !file.name.endsWith(".csv"))
            return show("Choose a CSV up to 500 KB");
          const r = Papa.parse<Row>(await file.text(), {
            header: true,
            skipEmptyLines: true,
          });
          if (r.errors.length || r.data.length > 100)
            return show(
              r.errors
                .map((x) => "Row " + x.row + " " + x.message)
                .join(", ") || "Maximum 100 rows",
            );
          set(r.data);
          show("");
          assign(
            Object.fromEntries(
              Object.keys(r.data[0] || {}).map((k) => [
                k,
                keys.find((a) => a.toLowerCase() === k.toLowerCase()) || "",
              ]),
            ),
          );
        }}
      />
      {error}
      {Object.keys(map).map((k) => (
        <label key={k}>
          {k}
          <select
            value={map[k]}
            onChange={(e) => assign({ ...map, [k]: e.target.value })}
          >
            <option value="">Ignore</option>
            {keys.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
      ))}
      {!!rows.length && (
        <button
          onClick={() =>
            review({
              kind: "CSV",
              rows: rows.map((r) => ({
                ...Object.fromEntries(
                  Object.keys(map)
                    .filter((k) => map[k])
                    .map((k) => [map[k], r[k]]),
                ),
                source: "CSV",
              })),
            })
          }
        >
          Preview rows
        </button>
      )}
    </section>
  );
}
export function Discover() {
  const { d, open, save } = useOS(),
    [data, set] = useState<Row | null>(null);
  return data ? (
    <Review data={data} reset={() => set(null)} />
  ) : (
    <>
      <div className="heading">
        <h1>Discover</h1>
        <button className="outline" onClick={() => open("Add opportunity")}>
          Manual entry
        </button>
      </div>
      <div className="grid2">
        <div className="stack">
          <section>
            <h2>Paste a hiring post</h2>
            <p>
              Use authorized text. Include Company, Role, Location and Skills on
              separate lines for best results.
            </p>
            <Form
              fields="url body"
              required="body"
              action="Review extraction"
              submit={async (v) => {
                const result = await api("extract", v);
                set({
                  ...result,
                  rows: result.rows.map((r: Row) => ({ ...r, url: v.url })),
                });
              }}
            />
          </section>
          <CSV review={set} />
        </div>
        <section>
          <h2>Find hiring posts</h2>
          <p>
            Search index API unavailable. Save a query to open a manual Google
            search. Results may be incomplete. Freshness refers to search
            results only.
          </p>
          <Form
            fields="intent candidate role location exclude days"
            required="intent days"
            initial={{
              intent: "hiring",
              candidate: "2027 batch",
              role: "software intern",
              location: "Pune",
              exclude: "course",
              days: "7",
            }}
            action="Save search"
            submit={(v) => save("searches", v)}
          />
          {d.searches.map(({ key, data: v }) => {
            const q =
              "site:linkedin.com/posts " +
              [v.intent, v.candidate, v.role, v.location]
                .filter(Boolean)
                .map((s) => '"' + s + '"')
                .join(" ") +
              (v.exclude ? " -" + v.exclude : "");
            return (
              <a
                className="line"
                key={key}
                target="_blank"
                rel="noreferrer"
                href={
                  "https://www.google.com/search?q=" +
                  encodeURIComponent(q) +
                  "&tbs=qdr:d" +
                  v.days
                }
              >
                {q} · {v.days}d ↗
              </a>
            );
          })}
        </section>
      </div>
    </>
  );
}
export function SettingsPage() {
  const { d, save } = useOS();
  return (
    <>
      <h1>Settings</h1>
      <div className="grid2">
        <section>
          <h2>Public Greenhouse boards</h2>
          <p>
            Enter an approved board token. Set hours to 0 for manual collection.
            “fixture” and “failure” are simulations.
          </p>
          <Form
            fields="key hours priority"
            initial={{ hours: "0", priority: "1" }}
            required="key hours"
            action="Save source"
            submit={(v) => save("sources", v)}
          />
          {d.sources.map((s) => (
            <div className="line" key={s.key}>
              <div>
                {s.key} · {s.type}
                <p>
                  Last success {fmt(s.last)} · Next{" "}
                  {s.hours ? fmt(s.next) : "Manual"}
                </p>
                <p className="red">{s.error}</p>
              </div>
              <button
                className="outline"
                onClick={() => save("scan", { key: s.key })}
              >
                Scan
              </button>
            </div>
          ))}
          <h2>Private workspace</h2>
          <p>
            Local only. Gmail, AI, contact providers and social index
            disconnected. Use pasted messages and manual contacts. No email is
            sent.
          </p>
          {["jobs", "tasks"].map((k) => (
            <a
              className="line"
              download={k + ".json"}
              key={k}
              href={
                "data:application/json;charset=utf-8," +
                encodeURIComponent(JSON.stringify(d[k as "jobs"]))
              }
            >
              Export {k} ↓
            </a>
          ))}
        </section>
        <section>
          <h2>Scan history</h2>
          {d.runs.map((r) => (
            <div className="line" key={r.key}>
              <div>
                {r.source} · {r.state} · Attempt {r.attempt}
                <p>
                  {fmt(r.updatedAt)} · {r.duration} ms {r.error}
                </p>
                <p>
                  {r.result &&
                    Object.entries(r.result)
                      .map(([k, v]) => k + " " + v)
                      .join(" · ")}
                  {r.state === "Retry" && fmt(r.after)}
                </p>
              </div>
              {["Retry", "Queued", "Running"].includes(r.state) && (
                <button onClick={() => save("runs/" + r.key, {}, "PATCH")}>
                  Cancel
                </button>
              )}
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
