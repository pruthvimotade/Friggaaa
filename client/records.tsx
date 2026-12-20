import { useState } from "react";
import { ResumeStudio } from "./resumes";
import { GmailDraft } from "./gmail";
import { Research } from "./recruiting";
import { profile, stages, statuses, intents, norm } from "../shared/domain";
import {
  useOS,
  Row,
  Dialog,
  Form,
  Logo,
  Remove,
  options,
  fmt,
  label,
  Empty,
} from "./ui";
export function Records({ page }: { page: string }) {
  const { d, open, save } = useOS(),
    [q, set] = useState("");
  const jobs = d.jobs.filter(
    (j) =>
      j.application &&
      norm(
        [
          label(j),
          j.application.stage,
          j.application.details?.priority,
          j.application.details?.applied,
        ].join(" "),
      ).includes(norm(q)),
  );
  if (page === "Profile") {
    const fields = Object.keys(profile.shape);
    return (
      <section>
        <h1>Candidate profile</h1>
        <p>
          {Math.round(
            (fields.filter((k) => d.profile[k]).length / fields.length) * 100,
          )}
          % complete · Use comma-separated lists. Changes recalculate your
          matches.
        </p>
        <Form
          fields={fields.join(" ")}
          required="name timezone"
          initial={{
            timezone: "Asia/Kolkata",
            followDays: "7",
            remindHours: "24",
            ...d.profile,
          }}
          submit={(v) => save("profile", v)}
        />
        <ResumeStudio />
      </section>
    );
  }
  const board = page === "Applications",
    companies = page === "Companies",
    contacts = page === "Contacts";
  const kind = board
    ? "Application"
    : companies
      ? "Company"
      : contacts
        ? "Contact"
        : "New draft";
  const rows = (
    companies ? d.companies : contacts ? d.contacts : d.drafts
  ).filter((r) => norm(JSON.stringify(r)).includes(norm(q)));
  return (
    <>
      <div className="heading">
        <h1>{page}</h1>
        <button className="primary" onClick={() => open(kind)}>
          + {kind}
        </button>
      </div>
      <input
        className="search"
        aria-label="Filter"
        value={q}
        onChange={(e) => set(e.target.value)}
        placeholder={
          board ? "Company, stage, date or priority" : "Filter records"
        }
      />
      {board ? (
        <div className="board">
          {stages.map((stage) => {
            const cards = jobs.filter((j) => j.application.stage === stage);
            return (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const key = e.dataTransfer.getData("text/plain");
                  if (jobs.some((j) => j.key === key))
                    save("applications", { key, stage });
                }}
              >
                <h3>
                  {stage} · {cards.length}
                </h3>
                {cards.map((j) => (
                  <button
                    key={j.key}
                    draggable
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/plain", j.key)
                    }
                    onClick={() => open("Application", j)}
                  >
                    <Logo name={j.company} />
                    <b>{j.company}</b>
                    {j.title}
                    <p>{fmt(j.application.updatedAt)}</p>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <section>
          {!rows.length && (
            <Empty>Use the add button to create your first record.</Empty>
          )}
          {rows.map((r) => {
            const company = d.companies.find((c) => c.key === r.companyId);
            return (
              <button
                className="line full"
                key={r.key}
                onClick={() => open(companies || contacts ? kind : "Draft", r)}
              >
                <Logo name={r.name || r.subject} />
                <div className="grow">
                  <h3>{r.name || r.subject}</h3>
                  <p>
                    {companies
                      ? d.jobs.filter((j) => j.companyId === r.key).length +
                        " opportunities · " +
                        (r.watch ? "Watching" : r.domain || "")
                      : contacts
                        ? company?.name + " · " + (r.email || "Email unknown")
                        : fmt(r.updatedAt)}
                  </p>
                </div>
                {r.status}
              </button>
            );
          })}
        </section>
      )}
    </>
  );
}
export function Editor({ kind, item: i }: { kind: string; item: Row }) {
  const { d, save, open, toast } = useOS(),
    [key, choose] = useState(i.job || i.key || "");
  const j = d.jobs.find((j) => j.key === key),
    a = j?.application;
  const select = (
    <label>
      Opportunity
      <select value={key} onChange={(e) => choose(e.target.value)}>
        <option value="">Select…</option>
        {d.jobs.map((o) => (
          <option key={o.key} value={o.key}>
            {label(o)}
          </option>
        ))}
      </select>
    </label>
  );
  const recipients = options(
    d.contacts.filter((c) => c.companyId === j?.companyId).sort((a, b) =>
      Number(!!b.email && b.email === j?.facts.email) - Number(!!a.email && a.email === j?.facts.email)),
    (r) => r.name + " · " + r.email + " · " + r.status,
  );
  const details = (v: Row, keys: string) =>
    Object.fromEntries(keys.split(" ").map((k) => [k, v[k] || ""]));
  return (
    <Dialog title={kind}>
      {kind === "Application" ? (
        <>
          {select}
          {j && (
            <>
              <Form
                key={key}
                fields="stage applied priority contact outreach positive notes evidence correction"
                required="stage"
                choices={{
                  stage: stages,
                  contact: recipients,
                  priority: ["High", "Normal", "Low"],
                  outreach: [
                    "None",
                    "Drafted",
                    "Approved",
                    "Sent",
                    "Replied",
                    "Bounced",
                    "Suppressed",
                  ],
                }}
                initial={{
                  stage: "Shortlisted",
                  outreach: "None",
                  ...a,
                  ...a?.details,
                }}
                submit={(v) =>
                  save("applications", {
                    ...v,
                    key,
                    details: details(v, "applied priority contact"),
                  })
                }
              />
              <div className="actions">
                <button onClick={() => open("Opportunity", j)}>
                  Opportunity
                </button>
                <button onClick={() => open("Task", { job: key })}>
                  Add task
                </button>
                <button onClick={() => open("New draft", { job: key })}>
                  New draft
                </button>
              </div>
              {d.tasks
                .filter((t) => t.job === key)
                .map((t) => (
                  <button key={t.key} onClick={() => open("Task", t)}>
                    {t.title} · {fmt(t.due)}
                  </button>
                ))}
              {a?.history.map((h: Row, n: number) => (
                <p key={n}>
                  {fmt(h.at)} · {h.stage} {h.outreach} {h.reason} {h.notes}
                </p>
              ))}
            </>
          )}
        </>
      ) : kind === "Company" ? (
        <>
          <Form
            fields="name domain website industry locations careers linkedin product evidence verified notes watch"
            required="name"
            initial={{ ...i, ...i.details }}
            submit={(v) =>
              save("companies", {
                ...v,
                details: details(
                  v,
                  "website industry locations linkedin verified",
                ),
              })
            }
          />
          {i.key && (
            <>
              <Research key={i.key} company={i} />
              <button onClick={() => open("Contact", { companyId: i.key })}>
                Add contact
              </button>
              {d.contacts
                .filter((c) => c.companyId === i.key)
                .map((c) => (
                  <button key={c.key} onClick={() => open("Contact", c)}>
                    {c.name} · {c.status}
                  </button>
                ))}
              {d.jobs
                .filter((o) => o.companyId === i.key)
                .map((o) => (
                  <button key={o.key} onClick={() => open("Opportunity", o)}>
                    {o.title} · {o.application?.stage || "Untracked"} ·{" "}
                    {o.application?.outreach}
                  </button>
                ))}
            </>
          )}
        </>
      ) : kind === "Contact" ? (
        <>
          <p>
            Professional channels only. Add a new record to change the recipient
            address.
          </p>
          <Form
            fields="companyId name email designation department location linkedin source status last reason notes"
            choices={{
              companyId: options(d.companies, (c) => c.name),
              status: statuses,
            }}
            required="companyId name source status"
            initial={{ status: "User supplied", ...i, ...i.details }}
            submit={(v) =>
              save("contacts", {
                ...v,
                details: details(
                  v,
                  "designation department location linkedin last notes",
                ),
              })
            }
          />
          {i.key && d.companies.filter(c => c.key === i.companyId).map(c =>
            <Research key={i.key} company={c} contact={i} />)}
          {i.key && <Remove path={"contacts/" + i.key} />}
        </>
      ) : kind === "New draft" ? (
        <>
          {select}
          {j && (
            <Form
              key={key}
              fields="contact intent"
              initial={{
                intent: i.intent || intents[0],
                contact: Object.keys(recipients)[0] || "",
              }}
              required="intent"
              choices={{ intent: intents, contact: recipients }}
              action="Generate local draft"
              submit={async (v) => {
                const result = await save("drafts", { ...v, job: key });
                if (result)
                  open(
                    "Draft",
                    d.drafts.find((r) => r.key === result.key) || result,
                  );
              }}
            />
          )}
        </>
      ) : (
        <>
          <p>
            To ·{" "}
            {d.contacts.find((c) => c.key === i.contact)?.email || "No address"}{" "}
            · Sent records a manual action.
          </p>
          <Form
            fields="contact subject body resume status"
            initial={i}
            choices={{
              contact: recipients,
              status: ["Drafted", "Approved", "Rejected", "Sent"],
            }}
            required="subject body status"
            submit={(v) => save("drafts/" + i.key, v, "PATCH")}
          />
          <div className="actions">
            {["subject", "body"].map((k) => (
              <button
                key={k}
                onClick={async () => {
                  await navigator.clipboard.writeText(i[k]);
                  toast("Copied saved " + k);
                }}
              >
                Copy saved {k}
              </button>
            ))}
            <button
              onClick={() => open("Task", { job: i.job, title: "Follow up" })}
            >
              Follow-up date
            </button>
            <Remove path={"drafts/" + i.key} />
          </div>
          <GmailDraft key={i.key} draft={i} />
          {i.history?.map((h: Row, n: number) => (
            <details key={n}>
              <summary>
                {fmt(h.at)} · {h.status}
              </summary>
              <pre>{h.subject + "\n" + h.body}</pre>
            </details>
          ))}
        </>
      )}
    </Dialog>
  );
}
