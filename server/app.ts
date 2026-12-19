import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
export const app = express();
app.use(
  helmet(),
  cors({ origin: "http://127.0.0.1:5174" }),
  express.json({ limit: "1mb" }),
);
app.use(
  "/api",
  rateLimit({ limit: 300, windowMs: 60000 }),
  (req, res, next) => {
    if (!["localhost", "127.0.0.1", "[::1]"].includes(req.hostname))
      return res.status(403).json({ error: "Local access only" });
    if (
      req.headers.origin &&
      !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.origin)
    )
      return res.status(403).json({ error: "Untrusted origin" });
    if (!["GET", "HEAD"].includes(req.method) && !req.is("application/json"))
      return res.status(415).json({ error: "JSON required" });
    next();
  },
);
app.get("/api/health", (_, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ ready });
});
app.use(express.static("dist/public"));
import { z } from "zod";
import {
  Application,
  Company,
  Contact,
  Draft,
  Job,
  Message,
  Profile,
  Run,
  Search,
  Source,
  Task,
} from "./db";
import { Problem, one, company, ingest, generate, followable } from "./jobs";
import { analyze, extract, hash } from "./parse";
import {
  profile,
  job,
  match,
  required,
  text,
  url,
  stages,
  statuses,
  intents,
  blocked,
  list,
  norm,
} from "../shared/domain";
const id = z.string().regex(/^[a-f0-9]{64}$/);
const now = () => new Date().toISOString();
const route = (
  path: string,
  fn: (body: any, key: string) => Promise<unknown>,
  method: "post" | "patch" | "delete" = "post",
) => {
  app[method]("/api/" + path, async (req, res) => {
    const k = (req.params as Record<string, string>).key;
    if (!req.body || Array.isArray(req.body) || typeof req.body !== "object")
      throw new Problem("Provide a JSON object");
    res.json(await fn(req.body, k ? id.parse(k) : ""));
  });
};
const candidate = async () =>
  (await Profile.findOne({ key: "local" }))?.data || {};
import { board, enqueue } from "./worker";
route("sources", async (b) => {
  const key = board.parse(b.key),
    hours = z.coerce.number().int().min(0).max(720).parse(b.hours),
    priority = z.coerce
      .number()
      .min(0)
      .max(10)
      .parse(b.priority || 0);
  return Source.findOneAndUpdate(
    { key },
    {
      type: ["fixture", "failure"].includes(key) ? "Simulation" : "Greenhouse",
      hours,
      priority,
      next: new Date(Date.now() + hours * 3600000),
    },
    { new: true, upsert: true },
  );
});
route("scan", async (b) =>
  enqueue((await one(Source, board.parse(b.key))).key),
);
route(
  "runs/:key",
  async (_, key) =>
    Run.updateOne(
      { key, state: { $in: ["Running", "Queued", "Retry"] } },
      { state: "Cancelled" },
    ),
  "patch",
);
route("searches", async (b) => {
  const data = z
    .object({
      intent: required,
      role: text,
      location: text,
      candidate: text,
      exclude: text,
      days: z.coerce.number().int().min(1).max(365),
    })
    .parse(b);
  return Search.findOneAndUpdate(
    { key: hash(data) },
    { data },
    { upsert: true, new: true },
  );
});
app.get("/api/dashboard", async (_, res) => {
  const [
    p,
    jobs,
    companies,
    contacts,
    apps,
    drafts,
    messages,
    tasks,
    runs,
    sources,
    searches,
  ] = await Promise.all([
    candidate(),
    ...[
      Job,
      Company,
      Contact,
      Application,
      Draft,
      Message,
      Task,
      Run,
      Source,
      Search,
    ].map((m) =>
      m
        .find()
        .sort({ updatedAt: -1 })
        .limit(m === Run ? 40 : 0)
        .lean(),
    ),
  ]);
  const feed = jobs.map((j: any) => ({
    ...j,
    ...match(p, j.facts),
    excluded: list(p.excluded).map(norm).includes(norm(j.company)),
    application: apps.find((a: any) => a.key === j.key),
  }));
  const follow = feed.filter(
    (j: any) =>
      j.application &&
      followable(
        j.application,
        contacts.filter((c: any) => c.companyId === j.companyId),
        drafts,
        Number(p.followDays || 7),
      ),
  );
  res.set("Cache-Control", "no-store").json({
    profile: p,
    jobs: feed,
    companies,
    contacts,
    apps,
    drafts,
    messages,
    tasks,
    runs,
    sources,
    searches,
    follow: follow.map((j: any) => j.key),
  });
});
route("profile", async (b) =>
  Profile.findOneAndUpdate(
    { key: "local" },
    { data: profile.parse(b) },
    { new: true, upsert: true },
  ),
);
route("extract", async (b) =>
  extract(text.pipe(z.string().min(1)).parse(b.body)),
);
route("jobs", async (b) => {
  const rows = z.array(job).min(1).max(100).parse(b.rows);
  const results = [];
  for (const f of rows)
    results.push(
      await ingest({
        ...f,
        source: ["CSV", "Hiring post"].includes(f.source) ? f.source : "Manual",
      }),
    );
  return results;
});
route(
  "jobs/:key",
  async (b, key) => {
    const j = await one(Job, key);
    const patch = z
      .object({
        favorite: z.boolean().optional(),
        override: text.optional(),
        mergedInto: z.union([id, z.literal("")]).optional(),
        facts: job.optional(),
      })
      .parse(b);
    if (patch.mergedInto) {
      const target = await one(Job, patch.mergedInto);
      if (
        target.companyId !== j.companyId ||
        target.key === key ||
        target.mergedInto ||
        (await Job.exists({ mergedInto: key })) ||
        (await Application.exists({ key })) ||
        (target.facts.req && j.facts.req && target.facts.req !== j.facts.req)
      )
        throw new Problem(
          "Merge only untracked duplicates from the same employer without conflicting requisitions.",
        );
    }
    if (patch.facts) {
      patch.facts.source = j.facts.source;
      patch.facts.externalId = j.facts.externalId;
      patch.facts.postId = j.facts.postId;
      if (patch.facts.company !== j.company || patch.facts.req !== j.facts.req)
        throw new Problem("Import changed company or requisition separately");
      j.title = patch.facts.title;
      j.change = "Edited " + now();
    }
    Object.assign(j, patch);
    return j.save();
  },
  "patch",
);
route("companies", async (b) => {
  const v = z
    .object({
      name: required,
      domain: text,
      notes: text,
      watch: z.boolean().default(false),
      product: text,
      evidence: text,
      careers: url,
      details: z
        .object({
          website: url,
          industry: text,
          locations: text,
          linkedin: url,
          verified: text,
        })
        .optional(),
    })
    .parse(b);
  if (b.key && (await one(Company, id.parse(b.key))).key !== hash(norm(v.name)))
    throw new Problem(
      "Create a separate company to change the employer identity",
    );
  const c = await company(v.name);
  Object.assign(c, v);
  return c.save();
});
route("contacts", async (b) => {
  const v = z
    .object({
      companyId: id,
      name: required,
      email: z.email().or(z.literal("")),
      source: required,
      status: z.enum(statuses),
      reason: text,
      details: z
        .object({
          designation: text,
          department: text,
          linkedin: url,
          location: text,
          last: text,
          notes: text,
        })
        .optional(),
    })
    .parse(b);
  await one(Company, v.companyId);
  const key = hash(v.companyId, (v.email || v.name).toLowerCase());
  if (b.key && id.parse(b.key) !== key)
    throw new Problem("Add a separate record for a new recipient");
  return Contact.findOneAndUpdate({ key }, v, { upsert: true, new: true });
});
for (const [path, model] of [
  ["contacts", Contact],
  ["tasks", Task],
  ["messages", Message],
  ["drafts", Draft],
] as const)
  route(
    path + "/:key",
    async (_, key) => (await one(model, key)).deleteOne(),
    "delete",
  );
route("applications", async (b) => {
  const v = z
    .object({
      key: id,
      stage: z.enum(stages),
      notes: text.optional(),
      evidence: url.optional(),
      outreach: z
        .enum([
          "None",
          "Drafted",
          "Approved",
          "Sent",
          "Replied",
          "Bounced",
          "Suppressed",
        ])
        .optional(),
      positive: z.boolean().optional(),
      correction: text.optional(),
      details: z
        .object({ applied: text, contact: text, priority: text })
        .optional(),
    })
    .parse(b);
  const target = await one(Job, v.key);
  if (
    v.details?.contact &&
    (await one(Contact, id.parse(v.details.contact))).companyId !==
      target.companyId
  )
    throw new Problem("Contact must belong to this employer");
  const a = await Application.findOne({ key: v.key });
  if (a && stages.indexOf(v.stage) < stages.indexOf(a.stage) && !v.correction)
    throw new Problem("Enter a reason to move backwards");
  if (a && stages.indexOf(a.stage) >= 6 && a.stage !== v.stage && !v.correction)
    throw new Problem("Reopening requires a correction reason");
  const event = {
    at: now(),
    stage: v.stage,
    from: a?.stage,
    reason: v.correction,
    outreach: v.outreach,
    notes: v.notes,
  };
  return Application.findOneAndUpdate(
    { key: v.key },
    { $set: v, $push: { history: event } },
    { upsert: true, new: true },
  );
});
route("drafts", async (b) => {
  const { job, contact, intent } = z
    .object({ job: id, contact: id.or(z.literal("")), intent: z.enum(intents) })
    .parse(b);
  const j = await one(Job, job),
    c = contact ? await one(Contact, contact) : null,
    p = await candidate(),
    a = await Application.findOne({ key: job });
  if (!p.name) throw new Problem("Save your candidate profile first");
  if (c && (c.companyId !== j.companyId || blocked(c.status)))
    throw new Problem("Contact unavailable or suppressed");
  if (
    intent === "Follow-up" &&
    (!a ||
      !followable(a, await Contact.find({ companyId: j.companyId }), [], 0))
  )
    throw new Problem("Follow-up suppressed");
  const key = hash(job, contact, intent),
    old = await Draft.findOne({ key });
  if (old) return { duplicate: true, key };
  return Draft.create({
    key,
    job,
    contact,
    intent,
    resume: p.version,
    status: "Drafted",
    ...generate(p, j, c, intent),
  });
});
route(
  "drafts/:key",
  async (b, key) => {
    const v = z
      .object({
        subject: required,
        body: z.string().trim().min(1).max(16000),
        status: z.enum(["Drafted", "Approved", "Rejected", "Sent"]),
        resume: text,
      })
      .parse(b);
    const d = await one(Draft, key);
    if (b.contact !== undefined && b.contact !== d.contact) {
      const newContact = await one(Contact, id.parse(b.contact));
      const j = await one(Job, d.job);
      if (newContact.companyId !== j.companyId || blocked(newContact.status))
        throw new Problem("Invalid recipient");
      d.contact = newContact.key;
      d.key = hash(d.job, d.contact, d.intent);
    }
    if (["Approved", "Sent"].includes(v.status)) {
      const c = d.contact && (await one(Contact, d.contact));
      if (!c?.email || blocked(c.status))
        throw new Problem("Choose an active work address first");
    }
    d.history.push({
      at: now(),
      status: d.status,
      body: d.body,
      subject: d.subject,
    });
    Object.assign(d, v);
    await d.save();
    if (v.status === "Sent")
      await Application.updateOne(
        {
          key: d.job,
          outreach: { $nin: ["Replied", "Bounced", "Suppressed"] },
        },
        {
          $set: { outreach: "Sent" },
          $push: {
            history: {
              at: now(),
              outreach: "Sent",
              stage: (await Application.findOne({ key: d.job }))?.stage,
            },
          },
        },
      );
    return d;
  },
  "patch",
);
const stamp = z.iso.datetime({ offset: true });
const mail = z.object({
  body: z.string().trim().min(1).max(16000),
  sender: text,
  subject: text,
  received: stamp,
  zone: z
    .string()
    .max(80)
    .refine((s) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: s });
        return true;
      } catch {
        return false;
      }
    }),
});
route("analyze", async (b) => {
  const m = mail.parse(b),
    input = m.subject + "\n" + m.body;
  const matches = (
    await Job.find({ key: { $in: await Application.distinct("key") } })
  ).filter(
    (j) =>
      norm(input).includes(norm(j.company)) ||
      (j.facts.req && input.includes(j.facts.req)),
  );
  return {
    ...analyze(input, m.received, m.zone),
    job: matches.length === 1 ? matches[0].key : "",
  };
});
const task = z.object({
  job: id.or(z.literal("")).default(""),
  title: required,
  due: stamp,
  priority: text,
  checklist: text,
  dependencies: text,
  notes: text,
  done: z.boolean().default(false),
});
route("messages", async (b) => {
  const m = mail.parse(b),
    v =
      b.eventOnly === true
        ? task.parse({ job: b.job, title: "Event", due: m.received })
        : task.parse(b),
    e = analyze(m.subject + "\n" + m.body, m.received, m.zone);
  if (e.category === "Unrelated")
    throw new Problem("No recruitment event identified");
  if (v.job) await one(Application, v.job);
  const key = hash(m.sender, m.subject, m.body, e.received);
  const result = await Message.updateOne(
    { key },
    {
      $setOnInsert: {
        job: v.job,
        data: {
          ...e,
          sender: m.sender,
          subject: m.subject,
          confirmed: b.eventOnly === true ? null : v.due,
        },
      },
    },
    { upsert: true },
  );
  const event = await one(Message, key);
  if (b.eventOnly === true || !event.data.confirmed)
    return { duplicate: !result.upsertedCount };
  await Task.updateOne(
    { key },
    {
      $setOnInsert: {
        ...v,
        job: event.job,
        due: event.data.confirmed,
        source: e.category,
        original: e.original,
        received: e.received,
      },
    },
    { upsert: true },
  );
  return { duplicate: !result.upsertedCount };
});
route("tasks", async (b) => {
  const v = task.parse(b);
  if (v.job) await one(Job, v.job);
  if (b.key) {
    const t = await one(Task, id.parse(b.key));
    t.history.push({ at: now(), previous: t.due, done: t.done });
    Object.assign(t, v);
    return t.save();
  }
  return Task.create({
    ...v,
    key: hash(crypto.randomUUID()),
    source: "Manual",
  });
});
app.use("/api", (_, res) =>
  res.status(404).json({ error: "Unknown endpoint" }),
);
app.get(/^(?!\/api).*/, (_, res) =>
  res.sendFile("dist/public/index.html", { root: process.cwd() }),
);
app.use(((err: any, _req, res, _next) => {
  void _next;
  if (err instanceof z.ZodError)
    return res.status(400).json({
      error: err.issues
        .map((i) => i.path.join(".") + " — " + i.message)
        .join("\n"),
    });
  const status =
    err instanceof Problem
      ? err.status
      : err.code === 11000
        ? 409
        : [400, 413].includes(err.status)
          ? err.status
          : 500;
  if (status === 500)
    console.error(JSON.stringify({ event: "request failed", type: err.name }));
  res.status(status).json({
    error:
      err instanceof Problem
        ? err.message
        : status === 409
          ? "Duplicate record"
          : status === 500
            ? "Service unavailable. Check database."
            : "Invalid or oversized request",
  });
}) as express.ErrorRequestHandler);
