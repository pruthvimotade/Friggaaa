import { useState } from "react";
import { GmailInbox, Proposal } from "./gmail";
import { Circle, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Form,
  useOS,
  Dialog,
  Row,
  Remove,
  label,
  options,
  api,
  local,
  zone,
  inputDate,
  utc,
  fmt,
  Empty,
} from "./ui";
import { ics, priorities } from "../shared/calendar";
const priority = ["High", "Normal", "Low"];
export function Tasks({ rows }: { rows: Row[] }) {
  const { open, save, d } = useOS(),
    reminderHours = Number(d.profile.remindHours ?? 24);
  return (
    <>
      {!rows.length && <Empty>No tasks in this view.</Empty>}
      {rows.map((t) => {
        const due = local(t.due),
          late = !t.done && due < local(),
          today = due.hasSame(local(), "day");
        return (
          <div className="line" key={t.key}>
            <button
              aria-label="Toggle task"
              onClick={() => save("tasks", { ...t, done: !t.done })}
            >
              {t.done ? <CheckCircle2 /> : <Circle />}
            </button>
            <button className="grow" onClick={() => open("Task", t)}>
              <div>
                <h3>{t.title}</h3>
                <p>
                  {d.jobs.find((j) => j.key === t.job)?.company} · {t.priority}
                </p>
              </div>
            </button>
            <p className={late ? "red" : today ? "accent" : ""}>
              {late ? "Overdue" : today ? "Today" : due.toFormat("d LLL")}
              <br />
              {due.toFormat("h:mm a")}
            </p>
            <a
              className="outline"
              aria-label={`Export ${t.title} as calendar event`}
              href={
                "data:text/calendar;charset=utf-8," +
                encodeURIComponent(
                  ics(
                    {
                      key: String(t.key),
                      title: String(t.title),
                      due: String(t.due),
                    },
                    reminderHours,
                  ),
                )
              }
              download={
                (t.title.replace(/[^a-z0-9._-]+/gi, "-").slice(0, 60) ||
                  "opportunity-task") + ".ics"
              }
            >
              Export .ics
            </a>
          </div>
        );
      })}
    </>
  );
}
export function TaskEditor({ item: t }: { item: Row }) {
  const { save, d, open } = useOS(),
    j = d.jobs.find((j) => j.key === t.job);
  return (
    <Dialog title="Task">
      <p>
        {zone} · {t.source} {t.original}
      </p>
      <Form
        fields="title due job priority checklist dependencies notes done"
        required="title due"
        initial={{
          priority: "Normal",
          ...t,
          due: t.due ? inputDate(t.due) : "",
        }}
        choices={{ job: options(d.jobs), priority }}
        submit={(v) => save("tasks", { ...v, due: utc(v.due) })}
      />
      {j && (
        <button onClick={() => open("Opportunity", j)}>Open {j.company}</button>
      )}
      {t.key && <Remove path={"tasks/" + t.key} />}
    </Dialog>
  );
}
export function Agenda() {
  const { d, open } = useOS(),
    [month, set] = useState(local().startOf("month")),
    [day, pick] = useState(""),
    [filter, show] = useState("Open"),
    [level, select] = useState("");
  const todayPriorities = priorities(
    d.tasks.map((task: Row) => ({ ...task, due: String(task.due) })),
    zone,
    Number(d.profile.remindHours ?? 24),
  ).today.slice(0, 5);
  const tasks = d.tasks
    .filter(
      (t) =>
        (!level || level === t.priority) &&
        (filter === "All" ||
          (filter === "Completed"
            ? t.done
            : !t.done &&
              (filter === "Open" ||
                (filter === "Overdue"
                  ? local(t.due) < local()
                  : local(t.due) >= local())))),
    )
    .sort((a, b) => a.due.localeCompare(b.due));
  return (
    <>
      <div className="heading">
        <h1>Calendar</h1>
        <button className="primary" onClick={() => open("Task")}>
          + Task
        </button>
      </div>
      <section>
        <h2>Today's priorities</h2>
        <Tasks rows={todayPriorities} />
      </section>
      <div className="grid2">
        <section>
          <h2>
            <button
              aria-label="Previous month"
              onClick={() => {
                set(month.minus({ months: 1 }));
                pick("");
              }}
            >
              <ChevronLeft />
            </button>
            {month.toFormat("LLLL yyyy")}
            <button
              aria-label="Next month"
              onClick={() => {
                set(month.plus({ months: 1 }));
                pick("");
              }}
            >
              <ChevronRight />
            </button>
          </h2>
          <div className="month">
            {"MTWTFSS".split("").map((s, i) => (
              <b key={i}>{s}</b>
            ))}
            {Array.from({ length: month.weekday - 1 }, (_, i) => (
              <i key={i} />
            ))}
            {Array.from({ length: month.daysInMonth || 0 }, (_, i) => {
              const date = month.plus({ days: i }),
                key = date.toISODate()!;
              return (
                <button
                  className={
                    day === key
                      ? "primary"
                      : date.hasSame(local(), "day")
                        ? "accent"
                        : ""
                  }
                  key={key}
                  onClick={() => pick(key === day ? "" : key)}
                >
                  {i + 1}
                  {tasks.some((t) => local(t.due).toISODate() === key) && <i />}
                </button>
              );
            })}
          </div>
          <p>{zone} · Select a date to filter the agenda.</p>
        </section>
        <section>
          <h2>
            {day || "Agenda"}
            <button onClick={() => pick("")}>All dates</button>
          </h2>
          <div className="filters">
            <select
              aria-label="Status"
              value={filter}
              onChange={(e) => show(e.target.value)}
            >
              {["Open", "Upcoming", "Overdue", "Completed", "All"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <select
              aria-label="Priority"
              value={level}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">All priorities</option>
              {priority.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>
          <Tasks
            rows={tasks.filter((t) => !day || local(t.due).toISODate() === day)}
          />
        </section>
      </div>
    </>
  );
}
export function Mailbox() {
  const { d, save, go } = useOS(),
    [review, set] = useState<Row | null>(null);
  return (
    <>
      <h1>Inbox</h1>
      <div className="grid2">
        <section>
          <GmailInbox review={set} />
          <h2>Import recruitment email</h2>
          <p>
            Paste an authorized message. Only a short excerpt and event details
            are saved after confirmation. Application stages stay unchanged.
          </p>
          <Form
            fields="sender subject received zone body"
            required="received zone body"
            initial={{ received: inputDate(), zone }}
            action="Analyze email"
            submit={async (v) => {
              const m = { ...v, received: utc(v.received, v.zone) };
              set({ mail: m, ...(await api("analyze", m)) });
            }}
          />
          {review && (
            <div key={review.mail.gmailId || review.mail.received + review.mail.subject + review.category}>
              <h2>
                {review.category} ·{" "}
                {review.review ? "Needs review" : fmt(review.due)}
              </h2>
              <p>{review.mail.sender} · {review.mail.subject}</p>
              <pre>{review.evidence}</pre>
              {review.proposal?.stage && <p>Suggested stage · {review.proposal.stage}</p>}
              {review.proposal?.outreach && <p>Suggested outreach · {review.proposal.outreach}</p>}
              <label>Link event to application
                <select name="job" value={review.job} onChange={e => set({ ...review, job: e.target.value })}>
                  <option value="">Unlinked</option>
                  {d.jobs.filter(j => j.application).map(j =>
                    <option key={j.key} value={j.key}>{label(j)}</option>)}
                </select>
              </label>
              {review.category !== "Unrelated" && (
                <button
                  className="outline"
                  onClick={async () => {
                    if (
                      await save("messages", {
                        ...review.mail,
                        confirmed: true,
                        job: review.job,
                        eventOnly: true,
                      })
                    )
                      set(null);
                  }}
                >
                  Save event without task
                </button>
              )}
              <p>
                {review.link} {review.duration} · Confirm time in {zone}
              </p>
              {review.category !== "Unrelated" && (
                <Form
                  fields="title due priority checklist notes"
                  required="title due"
                  choices={{ priority }}
                  initial={{
                    title: review.mail.subject || review.category,
                    due: review.due ? inputDate(review.due) : "",
                    priority: "High",
                    checklist:
                      "Review instructions\nPrepare response\nConfirm submission",
                  }}
                  action="Confirm and create task"
                  submit={async (v) => {
                    if (
                      await save("messages", {
                        ...review.mail,
                        ...v,
                        confirmed: true,
                        job: review.job,
                        due: utc(v.due),
                      })
                    )
                      go("Calendar");
                  }}
                />
              )}
            </div>
          )}
        </section>
        <section>
          <h2>Confirmed messages</h2>
          {d.messages.map((m) => (
            <div key={m.key} className="line">
              <div>
                {m.data.subject || m.data.category}
                <p>{m.data.evidence}</p>
                <Proposal message={m} />
                <p>
                  {m.data.confirmed ? fmt(m.data.confirmed) : "No deadline"}
                </p>
              </div>
              <Remove path={"messages/" + m.key} />
            </div>
          ))}
          <p>Deleting a message keeps its calendar task.</p>
        </section>
      </div>
    </>
  );
}
