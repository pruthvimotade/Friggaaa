import { Job, Company, Contact, Post } from "./db";
import { job, norm, Candidate, match, blocked } from "../shared/domain";
import { hash } from "./parse";
export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export async function one(model: typeof Job, key: string) {
  const row = await model.findOne({ key });
  if (!row) throw new Problem("Record not found", 404);
  return row;
}
export async function company(name: string) {
  return Company.findOneAndUpdate(
    { key: hash(norm(name)) },
    { $setOnInsert: { name } },
    { upsert: true, new: true },
  );
}
function clean(s: string) {
  if (!s) return "";
  const u = new URL(s);
  u.hash = "";
  for (const k of [...u.searchParams.keys()])
    if (/^(utm_|ref$|trk$)/.test(k)) u.searchParams.delete(k);
  u.searchParams.sort();
  return u.href.replace(/\/$/, "");
}
export async function ingest(input: unknown) {
  const f = job.parse(input),
    c = await company(f.company);
  const source = f.source || "Manual",
    url = clean(f.url),
    apply = clean(f.apply);
  const role = norm(f.title),
    ref = {
      source,
      url,
      apply,
      externalId: f.externalId,
      postId: f.postId,
      req: f.req,
      published: f.published,
    };
  const identity = f.externalId
    ? [source, f.externalId, f.req]
    : f.req
      ? ["req", f.req]
      : [role, apply || url || f.postId || hash(f)];
  const key = hash(c.key, ...identity);
  const candidates = await Job.find({ companyId: c.key });
  const existing =
    candidates.find((j) => j.key === key) ||
    candidates.find((j) => {
      if (f.req && j.facts.req && f.req !== j.facts.req) return false;
      return j.refs.some((r: typeof ref) => {
        if (f.externalId && r.externalId && source === r.source)
          return f.externalId === r.externalId;
        if (f.req && f.req === j.facts.req) return true;
        return (
          role === norm(j.title) &&
          ((url && url === r.url) ||
            (apply && apply === r.apply) ||
            (f.postId && f.postId === r.postId))
        );
      });
    });
  const similar =
    !existing &&
    candidates.find(
      (j) =>
        norm(j.title) === role &&
        norm(j.facts.location) === norm(f.location) &&
        !f.req,
    );
  const update: Record<string, unknown> = {
    lastSeen: new Date(),
    companyId: c.key,
    company: c.name,
    title: f.title,
    facts: f,
  };
  if (existing) {
    if (source === "Demo")
      return { key: existing.key, duplicate: true, possible: false };
    const changed = ["skills", "cutoff", "pay", "batches", "location"].filter(
      (k) =>
        f[k as keyof typeof f] && existing.facts[k] !== f[k as keyof typeof f],
    );
    if (changed.length) update.change = "Changed " + changed.join(", ");
    update.facts = {
      ...existing.facts,
      ...Object.fromEntries(
        Object.entries(f).filter(([k, v]) => v && k !== "notes"),
      ),
    };
  } else if (similar) update.change = "Possible duplicate " + similar.key;
  const saved = await Job.findOneAndUpdate(
    { key: existing?.key || key },
    { $set: update, $addToSet: { refs: ref } },
    { upsert: true, new: true },
  );
  if (f.postId)
    await Post.updateOne(
      { key: f.postId },
      { $set: { status: "Confirmed", data: { url, source } } },
      { upsert: true },
    );
  if (f.email)
    await Contact.updateOne(
      { key: hash(c.key, f.email.toLowerCase()) },
      {
        $setOnInsert: {
          companyId: c.key,
          name: "Recruitment team",
          email: f.email,
          status: "Published in source",
          source: url || source,
          reason: f.instructions,
        },
      },
      { upsert: true },
    );
  return { key: saved.key, duplicate: !!existing, possible: !!similar };
}
export function generate(p: Candidate, j: any, c: any, intent: string) {
  const asks: Record<string, string> = {
    "Referral request": "Would you be comfortable referring me for this role?",
    "Follow-up":
      "I wanted to follow up on my application. Is there any additional information I can provide?",
    "Application status inquiry":
      "Could you share an update on my application?",
    "Assessment clarification":
      "Could you clarify the assessment requirements and submission format?",
    "Assessment submission":
      "Please let me know if you need any further information about my submission.",
    "Internship request": "Would you consider my profile for this internship?",
    "Recruiter introduction":
      "Could we discuss how my background fits this opening?",
    "Hiring manager introduction":
      "I would welcome a conversation about your team’s priorities.",
  };
  const skills = match(p, j.facts).matched.join(", ");
  return {
    subject: intent + " · " + j.title + " at " + j.company,
    body: [
      "Hello " + (c?.name || "Hiring team") + ",",
      "I’m " +
        p.name +
        (p.college ? " from " + p.college : "") +
        ", interested in the " +
        j.title +
        " position at " +
        j.company +
        ".",
      [
        p.degree,
        skills && "Relevant skills: " + skills,
        p.experience,
        p.projects &&
          "Projects: " + p.projects.split(",").slice(0, 2).join(","),
        p.availability && "Available: " + p.availability,
      ]
        .filter(Boolean)
        .join("\n"),
      asks[intent] ||
        "Please consider my application. I would be happy to discuss my work.",
      [p.resume, p.portfolio, p.github, p.leetcode].filter(Boolean).join("\n"),
      "Best regards,\n" + p.name,
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
}
export function followable(
  a: any,
  contacts: any[],
  drafts: any[],
  days: number,
) {
  return (
    ["Applied", "Screening"].includes(a.stage) &&
    !["Replied", "Bounced", "Suppressed"].includes(a.outreach) &&
    Date.now() - Date.parse(a.updatedAt) >= days * 86400000 &&
    !contacts.some((c) => blocked(c.status)) &&
    !drafts.some(
      (d) =>
        d.job === a.key &&
        d.status !== "Rejected" &&
        (d.intent === "Follow-up" ||
          ["Drafted", "Approved"].includes(d.status)),
    )
  );
}
