import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
import * as gmail from "./gmail";
import { parseResumePdf } from "./resumePdf";
import { aiReady, analyzeFit, snapshot } from "./intelligence";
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
    const pdf = req.method === "POST" && req.path === "/resumes/parse" && req.is("application/pdf");
    if (!pdf && !["GET", "HEAD"].includes(req.method) && !req.is("application/json"))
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
  GmailExport,
  Job,
  Message,
  Profile,
  Resume,
  Run,
  Search,
  Suggestion,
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
  fn: (body: any, key: string, sid: string) => Promise<unknown>,
  method: "post" | "patch" | "delete" = "post",
) => {
  app[method]("/api/" + path, async (req, res) => {
    const k = (req.params as Record<string, string>).key;
    if (!req.body || Array.isArray(req.body) || typeof req.body !== "object")
      throw new Problem("Provide a JSON object");
    res.json(await fn(req.body, k ? id.parse(k) : "", gmailSession(req)));
  });
};
function gmailSession(req: express.Request) {
  return req.headers.cookie?.match(/(?:^|;\s*)os_gmail=([\w-]{43})(?:;|$)/)?.[1] || "";
}
const gmailCookie = { httpOnly: true, sameSite: "lax" as const, path: "/api" };
app.use("/api/gmail", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (gmail.configured() && req.headers.origin && req.headers.origin !== new URL(gmail.redirect()).origin)
    throw new Problem("Open the configured Gmail application origin", 403);
  next();
});
app.get("/api/gmail/status", (req, res) => {
  res.json(gmail.status(gmailSession(req)));
});
app.post("/api/gmail/connect", (req, res) => {
  const { compose, calendar } = z.object({ compose: z.boolean(), calendar: z.boolean().default(false) }).parse(req.body);
  if (!gmail.configured() || req.headers.host !== new URL(gmail.redirect()).host)
    throw new Problem("Check the Google client and callback address", 409);
  gmail.disconnect(gmailSession(req));
  const { sid, url } = gmail.begin(compose, calendar);
  res.cookie("os_gmail", sid, { ...gmailCookie, maxAge: 300000 }).json({ url });
});
app.get("/api/gmail/callback", async (req, res) => {
  try {
    const sid = await gmail.exchange(gmailSession(req), z.string().parse(req.query.state),
      z.string().max(4096).parse(req.query.code));
    res.cookie("os_gmail", sid, { ...gmailCookie, maxAge: 3600000 }).redirect("/Inbox");
  } catch {
    res.redirect("/Inbox?gmail=denied");
  }
});
app.post("/api/gmail/disconnect", (req, res) => {
  gmail.disconnect(gmailSession(req));
  res.clearCookie("os_gmail", gmailCookie).json({ disconnected: true });
});
route("gmail/recent", async (_, __, sid) => gmail.recent(sid));
route("gmail/preview", async (body, _, sid) => gmail.preview(sid, z.string().parse(body.id)));
route("gmail/drafts/:key", async (body, key, sid) => {
  const approval = z.object({
    confirmed: z.literal(true), updatedAt: z.iso.datetime(), email: z.email(), account: z.email(),
  }).parse(body);
  const session = gmail.status(sid);
  if (!session.compose || session.email !== approval.account)
    throw new Problem("Reconnect with Gmail draft permission", 409);
  const d = await one(Draft, key);
  if (d.gmailDraftId || !d.contact || d.updatedAt.toISOString() !== approval.updatedAt)
    throw new Problem("Check the latest saved draft and recipient", 409);
  const [c, j, application] = await Promise.all([
    one(Contact, d.contact), one(Job, d.job), Application.findOne({ key: d.job }),
  ]);
  if (c.companyId !== j.companyId || c.email !== approval.email)
    throw new Problem("Recipient changed. Review again.", 409);
  const raw = gmail.encodeDraft(d, c, application?.outreach);
  if (await Message.exists({ job: d.job, "data.proposal.outreach": { $in: ["Replied", "Bounced"] } }))
    throw new Problem("Review the recorded reply or bounce before outreach", 409);
  if (d.intent === "Follow-up" && (!application ||
      !followable(application, [c], await Draft.find({ job: d.job, key: { $ne: key } }),
        Number((await candidate()).followDays || 7))))
    throw new Problem("Follow-up suppressed or not due", 409);
  const exportKey = hash(d.job, c.email.toLowerCase(), d.intent);
  const claim = await GmailExport.updateOne({ key: exportKey },
    { $setOnInsert: { draft: key, state: "Pending" } }, { upsert: true });
  if (!claim.upsertedCount) throw new Problem("Export already attempted. Check Gmail drafts.", 409);
  // An uncertain response may mean Google already created it. Never retry silently.
  const externalId = await gmail.createDraft(sid, raw);
  await GmailExport.updateOne({ key: exportKey }, { state: "Created", externalId });
  await Draft.updateOne({ key }, { gmailDraftId: externalId });
  return { created: true };
});
const candidate = async () =>
  (await Profile.findOne({ key: "local" }))?.data || {};
app.use("/api/resumes", (_, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.post("/api/resumes/parse", express.raw({ type: "application/pdf", limit: "2mb" }), (req, res) => {
  if (!Buffer.isBuffer(req.body)) throw new Problem("Choose a PDF file", 415);
  try {
    res.json({ content: parseResumePdf(req.body) });
  } catch {
    throw new Problem("Could not extract text. Paste the resume text instead.");
  }
});
app.get("/api/resumes", async (_, res) => {
  const versions = await Resume.find({}, "key name createdAt").sort({ createdAt: -1 }).lean();
  res.json({ versions, ai: aiReady() });
});
route("resumes", async body => {
  const data = snapshot(body);
  await Resume.updateOne({ key: data.key }, { $setOnInsert: data }, { upsert: true });
  return { key: data.key };
});
route("resumes/:key/read", (_, key) => one(Resume, key));
route("resumes/:key", async (_, key) => (await one(Resume, key)).deleteOne(), "delete");
route("resumes/:key/fit", async (body, key) => {
  const input = z.object({ job: id, useAI: z.boolean().default(false) }).parse(body);
  const [resume, vacancy, profile] = await Promise.all([
    one(Resume, key), one(Job, input.job), candidate(),
  ]);
  const employer = await one(Company, vacancy.companyId);
  const roles = await Job.find({ companyId: vacancy.companyId }).distinct("key");
  const applications = await Application.find({ key: { $in: roles } }, "stage outreach").lean();
  return {
    ...await analyzeFit(resume, profile, job.parse(vacancy.facts), input.useAI),
    employer: {
      name: employer.name, product: employer.product, domain: employer.domain,
      evidence: employer.evidence, verified: employer.details?.verified,
      careers: employer.careers, roles: roles.length, applications,
    },
  };
});
import { board, budget, enqueue, reserve } from "./worker";
import { Usage } from "./db";
import { Throttled } from "./providers";
import { agency, companyDomain, lookup, Prospect, unavailable, workEmail } from "./recruiting";
import { providerOf, searchAccess } from "./providers";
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
      type: providerOf(key),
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
  const key = hash(data);
  const enabled = z.boolean().default(false).parse(b.enabled);
  const hours = z.coerce.number().int().min(0).max(720).default(0).parse(b.hours);
  return Search.findOneAndUpdate(
    { key },
    { data, enabled, hours, next: new Date(Date.now() + hours * 3600000) },
    { upsert: true, new: true },
  );
});
route("searches/:key/run", async (_, key) => {
  const item = await one(Search, key);
  const reason = searchAccess();
  if (!item.enabled || reason) throw new Problem(reason || "Search disabled", 409);
  return enqueue("search:" + key);
});
route("suggestions/:key/dismiss", async (_, key) =>
  Suggestion.updateOne({ key, status: "Pending" }, { status: "Dismissed" }),
);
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
    suggestions,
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
      Suggestion,
    ].map((m) =>
      m
        .find(m === Suggestion ? { status: "Pending" } : {})
        .sort({ updatedAt: -1 })
        .limit(m === Run ? 40 : m === Suggestion ? 50 : 0)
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
    suggestions: searchAccess() ? [] : suggestions,
    searchBlock: searchAccess(),
    budgets: await Promise.all(["Greenhouse", "Lever", "Ashby", "Brave", ...agency.options].map(budget)),
    contactProviders: agency.options.map(provider => ({ provider, reason: unavailable(provider) })),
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
  const suggestion = b.suggestion === undefined ? null :
    await one(Suggestion, id.parse(b.suggestion));
  if (suggestion) {
    if (b.confirmed !== true || suggestion.status !== "Pending" || searchAccess())
      throw new Problem("Review and confirm the pending post first", 409);
    if (rows.some(f => f.source !== "Hiring post" || f.url !== suggestion.url || !f.postId))
      throw new Problem("Keep the reviewed post URL and identity");
  }
  const results = [];
  for (const f of rows)
    results.push(
      await ingest({
        ...f,
        source: ["CSV", "Hiring post"].includes(f.source) ? f.source : "Manual",
      }),
    );
  if (suggestion)
    await Suggestion.updateOne({ key: suggestion.key }, { status: "Confirmed" });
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
// Retain only the filtered preview. Never trust provider evidence posted by the browser.
const previews = new Map<string, {
  companyId: string; domain: string; row: Prospect; created: number;
}>();
const previewTTL = 10 * 60_000;
route("companies/:key/research", async (body, key) => {
  const input = z.object({
    authorized: z.literal(true), provider: agency,
    action: z.enum(["domain", "search", "verify"]),
    contact: id.optional(), region: z.string().trim().max(80).default(""),
  }).parse(body);
  const { provider, action } = input;
  if (unavailable(provider)) throw new Problem(unavailable(provider), 409);
  if (provider === "Apollo" && action !== "search") throw new Problem("Use Hunter for this request");
  const employer = await one(Company, key);
  const domain = companyDomain(employer.domain || "");
  if (action !== "domain" && !domain) throw new Problem("Save a professional company domain first");
  const contact = action === "verify" ? await one(Contact, id.parse(input.contact)) : null;
  if (contact && (contact.companyId !== key || blocked(contact.status) ||
      !workEmail(contact.email || "", domain)))
    throw new Problem("Choose an active work address on this company domain");
  let result;
  try {
    result = await lookup({ ...input, company: employer.name, domain, email: contact?.email },
      () => reserve(provider));
  } catch (error) {
    if (error instanceof Throttled)
      await Usage.updateOne({ key: provider }, {
        $max: { cooldown: new Date(Date.now() + error.seconds * 1000) },
      });
    if (error instanceof Throttled || (error instanceof Error && error.message === "Provider paused"))
      throw new Problem("Provider quota or cooldown reached. Check Settings.", 429);
    throw new Problem("Provider unavailable or response invalid. Use manual contact entry.", 502);
  }
  if (contact && result.verification) {
    const verification = result.verification;
    const updated = await Contact.updateOne({ key: contact.key, status: contact.status, companyId: key },
      { verification, ...(verification.outcome === "Restricted" ? { status: "Do not contact" } :
          verification.outcome === "Invalid" ? { status: "Invalid" } : {}) });
    if (!updated.matchedCount) throw new Problem("Contact changed. Refresh first.", 409);
    return { verification };
  }
  const rows = result.prospects.map(row => {
    const token = crypto.randomUUID();
    if (previews.size >= 250) previews.delete(previews.keys().next().value!);
    previews.set(token, { companyId: key, domain, row, created: Date.now() });
    setTimeout(() => previews.delete(token), previewTTL).unref();
    return { ...row, token };
  });
  return { domain: result.domain, rows };
});
route("companies/:key/contact", async (body, key) => {
  const { token, reason } = z.object({
    token: z.uuid(), confirmed: z.literal(true), reason: required,
  }).parse(body);
  const preview = previews.get(token);
  const employer = await one(Company, key);
  if (!preview || preview.companyId !== key || preview.created + previewTTL <= Date.now() ||
      preview.domain !== companyDomain(employer.domain || ""))
    throw new Problem("Preview expired or company changed. Search again.", 409);
  const { row } = preview;
  const contactKey = hash(key, (row.email || row.name).toLowerCase());
  const saved = await Contact.updateOne({ key: contactKey }, { $setOnInsert: {
    companyId: key, name: row.name, email: row.email, status: "Unverified", reason,
    source: row.provider, details: { designation: row.title, location: row.location },
    provenance: { provider: row.provider, domain: preview.domain, reference: row.reference,
      confidence: row.confidence, retrievedAt: new Date(preview.created), confirmedAt: new Date() },
  } }, { upsert: true });
  previews.delete(token);
  return { key: contactKey, duplicate: !saved.upsertedCount };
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
  if (!b.key) {
    const result = await Contact.updateOne({ key }, { $setOnInsert: v }, { upsert: true });
    if (!result.upsertedCount) return { key, duplicate: true };
    return one(Contact, key);
  }
  const saved = await Contact.findOneAndUpdate(
    { key, ...(!blocked(v.status) ? { status: { $nin: statuses.filter(blocked) } } : {}) },
    v, { new: true },
  );
  if (!saved) throw new Problem("Contact unavailable or suppressed", 409);
  return saved;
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
  gmailId: id.optional(),
  thread: id.optional(),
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
async function interpret(m: z.infer<typeof mail>, selected?: string) {
  const input = m.subject + "\n" + m.body;
  const address = (m.sender.match(/<([^<>]+)>/)?.[1] || m.sender).trim().toLowerCase();
  const senders = z.email().safeParse(address).success
    ? await Contact.find({ email: address }).collation({ locale: "en", strength: 2 }) : [];
  const jobs = await Job.find({ key: { $in: await Application.distinct("key") } });
  const prior = m.thread ? await Message.distinct("job", { "data.thread": m.thread }) : [];
  const threadJobs = jobs.filter(j => prior.includes(j.key));
  const named = jobs.filter(j => norm(input).includes(norm(j.company)) ||
      (j.facts.req && input.includes(j.facts.req)));
  const known = jobs.filter(j => senders.some(c => c.companyId === j.companyId));
  const matches = threadJobs.length ? threadJobs : named.length ? named : known;
  const job = selected ?? (matches.length === 1 ? matches[0].key : "");
  const fromContact = known.some(j => j.key === job);
  const result = analyze(input, m.received, m.zone);
  const proposal = gmail.suggestion(result.category, m.subject, fromContact);
  if (proposal.outreach === "Replied" && result.category === "Unrelated") result.category = "Update";
  return { ...result, job, proposal };
}
route("analyze", async (b, _, sid) => {
  const m = mail.parse(b);
  gmail.checkReview(sid, m);
  return interpret(m);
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
route("messages", async (b, _, sid) => {
  const m = mail.parse(b);
  gmail.checkReview(sid, m);
  if (m.gmailId && b.confirmed !== true) throw new Problem("Confirm this message first", 409);
  const v = b.eventOnly === true
    ? task.parse({ job: b.job, title: "Event", due: m.received })
    : task.parse(b);
  const e = await interpret(m, v.job);
  if (e.category === "Unrelated")
    throw new Problem("No recruitment event identified");
  if (v.job) await one(Application, v.job);
  const key = m.gmailId || hash(m.sender, m.subject, m.body, e.received);
  const result = await Message.updateOne(
    { key },
    {
      $setOnInsert: {
        job: v.job,
        data: {
          ...e,
          thread: m.thread,
          provider: m.gmailId ? "Gmail" : "Paste",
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
route("gmail/calendar/:key", async (body, key, sid) => {
  const input = z.object({ confirmed: z.literal(true), account: z.email(), updatedAt: stamp }).parse(body);
  const t = await one(Task, key);
  if (t.done || t.review || t.updatedAt.toISOString() !== input.updatedAt)
    throw new Problem("Review the current open deadline first", 409);
  return gmail.calendarEvent(sid, input.account, t, Number((await candidate()).remindHours || 24));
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
