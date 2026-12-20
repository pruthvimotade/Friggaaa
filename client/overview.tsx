import { useState } from "react";
import {
  BriefcaseBusiness,
  Send,
  CalendarClock,
  Target,
  ArrowUpRight,
  Bookmark,
  Plus,
  ArrowRight,
  Clock3,
  Sparkles,
  ChartPie,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { stages, norm, list } from "../shared/domain";
import {
  useOS,
  Row,
  Dialog,
  Badge,
  Logo,
  Empty,
  fmt,
  local,
  words,
} from "./ui";
import { Tasks } from "./schedule";
const active = (j: Row) => !j.expiredAt && !j.mergedInto && !j.facts.archived;
const rank = (a: Row, b: Row) =>
  (b.score ?? -1) - (a.score ?? -1) || b.coverage - a.coverage;
function Pipeline() {
  const { d } = useOS();
  const groups = [
    "Applied",
    "Screening",
    "Assessment",
    "Interview",
    "Other",
  ].map((name, i) => ({
    name,
    value: d.apps.filter((a) =>
      i === 4 ? !stages.slice(2, 6).includes(a.stage) : a.stage === name,
    ).length,
    color: ["#6155df", "#42a8ec", "#f0ad49", "#2cb695", "#a2a8bc"][i],
  }));
  return (
    <section>
      <h2>
        <ChartPie />
        Application pipeline
      </h2>
      <div className="ring">
        {d.apps.length > 0 && (
          <div>
            <PieChart width={158} height={158}>
              <Pie
                data={groups}
                dataKey="value"
                innerRadius={55}
                outerRadius={74}
                paddingAngle={2}
                stroke="none"
                isAnimationActive={false}
              >
                {groups.map((g) => (
                  <Cell key={g.name} fill={g.color} />
                ))}
              </Pie>
            </PieChart>
            <strong>
              {d.apps.length}
              <p>Tracked</p>
            </strong>
          </div>
        )}
        <div>
          {groups.map((g) => (
            <p key={g.name}>
              <i style={{ background: g.color }} />
              {g.name}
              <b>{g.value}</b>
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
export function Home() {
  const { d, open, go } = useOS(),
    today = local(),
    jobs = d.jobs.filter(active),
    tasks = d.tasks
      .filter((t) => !t.done)
      .sort((a, b) => Date.parse(a.due) - Date.parse(b.due));
  const rec = jobs
    .filter(
      (j) =>
        !j.application &&
        !j.excluded &&
        j.eligibility !== "Ineligible" &&
        j.score !== null,
    )
    .sort(rank)
    .slice(0, 5);
  const metrics = [
    ["Opportunities", jobs.length, BriefcaseBusiness, "Opportunities"],
    [
      "High match",
      jobs.filter((j) => j.score >= 80 && j.eligibility !== "Ineligible")
        .length,
      Target,
      "Opportunities?min=80",
    ],
    ["Applications", d.apps.length, Send, "Applications"],
    ["Open tasks", tasks.length, CalendarClock, "Calendar"],
  ] as const;
  const recent = [
    ...d.jobs.map((j) => ({
      name: j.company + " · " + j.title,
      date: j.createdAt,
    })),
    ...d.apps.flatMap((a) =>
      a.history.map((h: Row) => ({
        name: d.jobs.find((j) => j.key === a.key)?.company + " → " + h.stage,
        date: h.at,
      })),
    ),
    ...d.drafts.map((a) => ({ name: a.subject, date: a.updatedAt })),
    ...d.tasks
      .filter((t) => t.done)
      .map((t) => ({ name: "Completed · " + t.title, date: t.updatedAt })),
  ].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  return (
    <>
      <div className="heading">
        <div>
          <h1>
            {d.profile.name
              ? "Good " +
                (today.hour < 12
                  ? "morning"
                  : today.hour < 17
                    ? "afternoon"
                    : "evening") +
                ", " +
                d.profile.name.split(" ")[0]
              : "Welcome to OpportunityOS"}
          </h1>
          <p>
            {today.toFormat("cccc, d LLLL yyyy")} ·{" "}
            {tasks.filter((t) => local(t.due) < today).length} overdue ·{" "}
            {d.follow.length} follow-ups
          </p>
        </div>
        <button className="outline" onClick={() => go("Discover")}>
          <Plus />
          Import hiring post
        </button>
      </div>
      {!d.profile.name && (
        <button className="primary" onClick={() => go("Profile")}>
          Set up your candidate profile
        </button>
      )}
      <div className="metrics">
        {metrics.map(([name, n, Icon, path]) => (
          <button key={name} onClick={() => go(path)}>
            <i>
              <Icon />
            </i>
            <div>
              <p>{name}</p>
              <strong>{n}</strong>
            </div>
            <ArrowUpRight />
          </button>
        ))}
      </div>
      <div className="grid2">
        <div className="stack">
          <section>
            <h2>
              <Sparkles />
              Top matches
              <button onClick={() => go("Opportunities")}>
                View all <ArrowRight />
              </button>
            </h2>
            <JobRows rows={rec} compact />
          </section>
          <section>
            <h2>Recent activity</h2>
            {recent.slice(0, 5).map((r, i) => (
              <div className="line" key={i}>
                {r.name}
                <p>{fmt(r.date)}</p>
              </div>
            ))}
          </section>
        </div>
        <div className="stack">
          <section>
            <h2>
              <Clock3 />
              Priorities
              <button onClick={() => go("Calendar")}>
                Calendar <ArrowRight />
              </button>
            </h2>
            <Tasks rows={tasks.slice(0, 4)} />
            {d.follow.map((key) => (
              <button
                key={key}
                onClick={() =>
                  open("New draft", { job: key, intent: "Follow-up" })
                }
              >
                Follow up · {d.jobs.find((j) => j.key === key)?.company}
              </button>
            ))}
          </section>
          <Pipeline />
          <section>
            <h2>
              Source health
              <button onClick={() => go("Settings")}>Manage</button>
            </h2>
            {d.sources.map((s) => (
              <div className="line" key={s.key}>
                {s.key}
                <p>
                  {s.error ||
                    d.runs.find((r) => r.source === s.key)?.state ||
                    "No scans"}
                </p>
              </div>
            ))}
            <button onClick={() => go("Inbox")}>
              Import assessment email →
            </button>
          </section>
        </div>
      </div>
    </>
  );
}
function JobRows({
  rows,
  compact = false,
}: {
  rows: Row[];
  compact?: boolean;
}) {
  const { open, save } = useOS();
  return (
    <>
      {!rows.length && (
        <Empty>
          No matches yet. Import a post in Discover or adjust filters.
        </Empty>
      )}
      {rows.map((j) => (
        <div className="job line" key={j.key}>
          <Logo name={j.company} />
          <button className="grow" onClick={() => open("Opportunity", j)}>
            <div>
              <h3>{j.title}</h3>
              {j.expiredAt ? <p>Expired · {fmt(j.expiredAt)}</p> :
                j.boards?.length > 0 && <p>Last seen {fmt(j.lastSeen)}</p>}
              <p>
                {[j.company, j.facts.location, j.facts.mode]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <p>
                {[j.facts.type, j.facts.pay || "Pay unknown", j.facts.source]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {!compact && (
                <p>
                  {j.application?.stage || "Untracked"} ·{" "}
                  {j.facts.published || "Publication unknown"}{" "}
                  {j.facts.deadline && " · Due " + j.facts.deadline}{" "}
                  {j.change?.split(" ").slice(0, 2).join(" ")}
                </p>
              )}
            </div>
          </button>
          <div className="center">
            <Badge job={j} />
            <p>{j.eligibility}</p>
          </div>
          <button
            aria-label="Save opportunity"
            onClick={() =>
              save("jobs/" + j.key, { favorite: !j.favorite }, "PATCH")
            }
          >
            <Bookmark fill={j.favorite ? "currentColor" : "none"} />
          </button>
        </div>
      ))}
    </>
  );
}
export function Feed({ initial }: { initial: string }) {
  const { d } = useOS(),
    [f, set] = useState<Row>({
      search: initial,
      min: new URLSearchParams(location.search).get("min") || "",
      show: "Active",
    }),
    [page, num] = useState(0);
  const selects: Row = {
    show: ["Active", "Saved", "Archived", "Expired", "Merged", "All"],
    eligibility: ["Eligible", "Needs review", "Ineligible"],
    sort: ["Best fit", "Newest", "Coverage"],
  };
  for (const k of ["location", "type", "mode", "source", "minYears"])
    selects[k] = [
      ...new Set(
        d.jobs
          .map((j) => j.facts[k === "minYears" ? "min" : k])
          .filter(Boolean),
      ),
    ];
  const rows = d.jobs
    .filter(
      (j) =>
        (f.show === "All" ||
          (f.show === "Expired" ? j.expiredAt : f.show === "Merged"
            ? j.mergedInto
            : f.show === "Archived"
              ? j.facts.archived
              : f.show === "Saved"
                ? j.favorite
                : active(j))) &&
        (!f.min || (j.score >= +f.min && j.eligibility !== "Ineligible")) &&
        (!f.eligibility || j.eligibility === f.eligibility) &&
        norm(Object.values(j.facts).join(" ")).includes(norm(f.search)) &&
        ["location", "type", "mode", "source", "minYears"].every(
          (k) => !f[k] || j.facts[k === "minYears" ? "min" : k] === f[k],
        ) &&
        (!f.since || j.createdAt >= f.since) &&
        (!f.pay || j.pay?.low >= +f.pay),
    )
    .sort(
      f.sort === "Newest"
        ? (a, b) => b.createdAt.localeCompare(a.createdAt)
        : f.sort === "Coverage"
          ? (a, b) => b.coverage - a.coverage
          : rank,
    );
  return (
    <>
      <h1>Opportunities · {rows.length}</h1>
      <section>
        <div className="filters">
          {[
            "search",
            "show",
            "eligibility",
            "min",
            "sort",
            "location",
            "source",
            "type",
            "mode",
            "minYears",
            "since",
            "pay",
          ].map((k) => {
            const props = {
              value: f[k] || "",
              onChange: (e: any) => {
                set({ ...f, [k]: e.target.value });
                num(0);
              },
            };
            return (
              <label key={k}>
                {k === "min"
                  ? "Min fit %"
                  : k === "search"
                    ? "Role, skill, company"
                    : k === "pay"
                      ? "Minimum INR"
                      : words(k)}
                {selects[k] ? (
                  <select {...props}>
                    <option value="">Any</option>
                    {selects[k].map((v: string) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    {...props}
                    type={
                      k === "since"
                        ? "date"
                        : k === "search"
                          ? "text"
                          : "number"
                    }
                  />
                )}
              </label>
            );
          })}
        </div>
        <JobRows rows={rows.slice(page * 25, page * 25 + 25)} />
        <div className="actions">
          <button disabled={!page} onClick={() => num(page - 1)}>
            Previous
          </button>
          Page {page + 1}
          <button
            disabled={(page + 1) * 25 >= rows.length}
            onClick={() => num(page + 1)}
          >
            Next
          </button>
        </div>
      </section>
    </>
  );
}
export function Detail({ j }: { j: Row }) {
  const { d, open, save } = useOS(),
    f = j.facts;
  const patch = (b: Row) => save("jobs/" + j.key, b, "PATCH");
  const related = d.jobs.filter((o) => o.mergedInto === j.key);
  return (
    <Dialog title="Opportunity">
      <h1>{j.title}</h1>
      <h3>
        {j.company} · {f.location || "Location unknown"}
      </h3>
      <div className="actions">
        <button className="primary" onClick={() => open("Application", j)}>
          {j.application?.stage || "Track application"}
        </button>
        <button onClick={() => open("New draft", { job: j.key })}>
          Create draft
        </button>
        <button onClick={() => open("Edit opportunity", j)}>Edit</button>
        <button onClick={() => patch({ favorite: !j.favorite })}>
          {j.favorite ? "Unsave" : "Save"}
        </button>
        <button
          onClick={() => patch({ facts: { ...f, archived: !f.archived } })}
        >
          {f.archived ? "Restore" : "Archive"}
        </button>
      </div>
      <section>
        <h2>
          <Badge job={j} />
          {j.eligibility} · {j.coverage}% evidence
        </h2>
        {j.components.map((c: Row) => (
          <div className="line" key={c.name}>
            {c.name}
            <b>
              {c.value ?? "Unknown"} / {c.weight}
            </b>
          </div>
        ))}
        {["matched", "missing", "passed", "failed", "unknown"].map((k) => (
          <p key={k} className={k === "failed" ? "red" : ""}>
            {words(k)} · {j[k].join(", ") || "—"}
          </p>
        ))}
        <button
          onClick={() => {
            const override = prompt("Record override reason", j.override);
            if (override?.trim()) patch({ override });
          }}
        >
          Override · {j.override || "Add reason"}
        </button>
      </section>
      {f.deadline && (
        <button
          onClick={() =>
            open("Task", {
              title: "Apply · " + j.company,
              job: j.key,
              notes: f.deadline,
            })
          }
        >
          Schedule application deadline · {f.deadline}
        </button>
      )}
      <h2>Application route</h2>
      {f.instructions || "Check the original listing"}{" "}
      {f.apply && (
        <a target="_blank" rel="noreferrer" href={f.apply}>
          Open application ↗
        </a>
      )}
      <button
        onClick={() =>
          open(
            "Company",
            d.companies.find((c) => c.key === j.companyId),
          )
        }
      >
        {j.company} · Company profile
      </button>
      {d.contacts
        .filter((c) => c.companyId === j.companyId)
        .map((c) => (
          <button key={c.key} onClick={() => open("Contact", c)}>
            {c.email || c.name} · {c.status}
          </button>
        ))}
      <section>
        {Object.keys(f)
          .filter((k) => f[k] && k !== "postId" && k !== "description")
          .map((k) => (
            <p key={k}>
              <b>{words(k)}</b> · {String(f[k])}
            </p>
          ))}
        <pre>{f.description}</pre>
      </section>
      <p>
        Discovered {fmt(j.firstSeen || j.createdAt)} · Last seen{" "}
        {fmt(j.lastSeen || j.createdAt)} · Updated {fmt(j.updatedAt)} ·{" "}
        {j.change}
      </p>
      {j.expiredAt && <p>Expired after repeated complete scans · {fmt(j.expiredAt)}</p>}
      {Object.values<Row>(j.observations || {}).map(o => (
        <p key={o.board}>
          {o.board} · First seen {fmt(o.firstSeen)} · Last seen {fmt(o.lastSeen)}
          {o.misses > 0 && " · Missing in " + o.misses + " complete scans"}
        </p>
      ))}
      {[j, ...related]
        .flatMap((o) => o.refs)
        .map((r, i) => (
          <p key={i}>
            {r.source} · {r.externalId} · Published {r.published || "unknown"}{" "}
            {r.url && (
              <a href={r.url} target="_blank" rel="noreferrer">
                Original ↗
              </a>
            )}
          </p>
        ))}
      {j.mergedInto ? (
        <button onClick={() => patch({ mergedInto: "" })}>Unmerge</button>
      ) : (
        <select
          aria-label="Merge"
          value=""
          onChange={(e) =>
            e.target.value &&
            confirm("Hide this duplicate under the selected opportunity?") &&
            patch({ mergedInto: e.target.value })
          }
        >
          <option value="">Merge into…</option>
          {d.jobs
            .filter((o) => o.companyId === j.companyId && o.key !== j.key)
            .map((o) => (
              <option value={o.key} key={o.key}>
                {o.title} {o.facts.req}
              </option>
            ))}
        </select>
      )}
    </Dialog>
  );
}
export function Analytics() {
  const { d } = useOS(),
    submitted = d.apps.filter((a) =>
      a.history.some((h: Row) => h.stage === "Applied"),
    ),
    sent = d.apps.filter((a) =>
      ["Sent", "Replied", "Bounced"].includes(a.outreach),
    );
  const gaps = list(d.jobs.flatMap((j) => j.missing).join(","));
  const replies = sent.filter((a) => a.outreach === "Replied");
  const times = replies.flatMap((a) => {
    const sentAt = a.history.find((h: Row) => h.outreach === "Sent")?.at;
    const repliedAt = a.history.find(
      (h: Row) => h.outreach === "Replied" && h.at >= sentAt,
    )?.at;
    return repliedAt
      ? [(Date.parse(repliedAt) - Date.parse(sentAt)) / 3600000]
      : [];
  });
  const interviews = submitted.filter((a) =>
    a.history.some((h: Row) => h.stage === "Interview"),
  );
  const rate = (hits: number, total: number) =>
    total ? Math.round((100 * hits) / total) + "%" : "Unknown";
  const weeks = [3, 2, 1, 0].map((n) => {
    const start = local().startOf("week").minus({ weeks: n });
    return {
      week: start.toFormat("d LLL"),
      applications: submitted.filter((a) =>
        local(a.history.find((h: Row) => h.stage === "Applied").at).hasSame(
          start,
          "week",
        ),
      ).length,
    };
  });
  return (
    <>
      <h1>Analytics</h1>
      <div className="grid2">
        <section>
          <h2>Applications by week</h2>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={weeks}>
              <XAxis dataKey="week" />
              <Tooltip />
              <Bar dataKey="applications" fill="#655bdc" radius={5} />
            </BarChart>
          </ResponsiveContainer>
        </section>
        <Pipeline />
        <section>
          <h2>Funnel · recorded milestones</h2>
          {stages.map((s) => (
            <div className="line" key={s}>
              {s}
              <b>
                {s === "Discovered"
                  ? d.jobs.filter(active).length
                  : d.apps.filter((a) =>
                      a.history.some((h: Row) => h.stage === s),
                    ).length}
              </b>
            </div>
          ))}
        </section>
        <section>
          <h2>Outreach</h2>
          <p>
            {sent.filter((a) => a.outreach === "Replied").length} replies ·{" "}
            {sent.filter((a) => a.positive).length} positive / {sent.length}{" "}
            marked sent, bounced or replied
          </p>
          <p>
            Reply rate · {rate(replies.length, sent.length)} of {sent.length}{" "}
            outreach records
          </p>
          <p>
            Mean reply time ·{" "}
            {times.length
              ? (times.reduce((a, b) => a + b) / times.length).toFixed(1) +
                " hours"
              : "Unknown"}{" "}
            ({times.length} dated pairs)
          </p>
          <p>
            Interview conversion · {rate(interviews.length, submitted.length)}{" "}
            of {submitted.length} submitted
          </p>
          <h2>Missing skills</h2>
          {[...new Set(gaps)].map((g) => (
            <div key={g} className="line">
              {g}
              <b>{gaps.filter((v) => v === g).length}</b>
            </div>
          ))}
          <h2>Sources</h2>
          {[...new Set(d.jobs.map((j) => j.facts.source))].map((s) => (
            <p key={s}>
              {s} · {d.jobs.filter((j) => j.facts.source === s).length}
            </p>
          ))}
        </section>
      </div>
    </>
  );
}
