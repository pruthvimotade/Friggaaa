import { z } from "zod";
import { DateTime } from "luxon";
export const required = z.string().trim().min(1).max(240);
export const text = z.string().trim().max(16000).default("");
export const url = z
  .union([z.literal(""), z.url({ protocol: /^https?$/ })])
  .default("");
const email = z.union([z.literal(""), z.email()]).default("");
const number = z
  .string()
  .regex(/^(\d{1,8}(\.\d+)?)?$/, "Enter a positive number")
  .default("");
const year = z
  .string()
  .regex(/^(20\d\d)?$/)
  .default("");
export const profile = z
  .object({
    name: required,
    email,
    phone: text,
    degree: text,
    college: text,
    year,
    cgpa: number,
    scale: number,
    skills: text,
    technologies: text,
    years: number,
    experience: text,
    projects: text,
    achievements: text,
    roles: text,
    locations: text,
    modes: text,
    types: text,
    excluded: text,
    stipend: number,
    salary: number,
    duration: text,
    availability: text,
    relocate: text,
    resume: url,
    version: text,
    portfolio: url,
    github: url,
    linkedin: url,
    leetcode: url,
    timezone: z
      .string()
      .refine((v) => DateTime.now().setZone(v).isValid)
      .default("Asia/Kolkata"),
    followDays: number,
    remindHours: number,
  })
  .refine((p) => !p.cgpa || +p.cgpa <= Number(p.scale || 10), {
    path: ["cgpa"],
    message: "CGPA cannot exceed grading scale",
  });
export const job = z
  .object({
    company: required,
    title: required,
    location: text,
    type: text,
    mode: text,
    skills: text,
    preferred: text,
    batches: text,
    degree: text,
    cutoff: number,
    min: number,
    max: number,
    joining: text,
    restriction: text,
    pay: text,
    duration: text,
    deadline: text,
    apply: url,
    email,
    instructions: text,
    url,
    req: text,
    externalId: text,
    published: z.union([z.literal(""), z.iso.date()]).default(""),
    poster: text,
    description: text,
    notes: text,
    postId: text,
    source: text,
    archived: z.boolean().default(false),
  })
  .refine((j) => !j.min || !j.max || +j.min <= +j.max, {
    path: ["max"],
    message: "Check experience range",
  })
  .refine((j) => !j.cutoff || +j.cutoff <= 10, {
    path: ["cutoff"],
    message: "Use a 10 point cutoff",
  });
export type JobInput = z.infer<typeof job>;
export type Candidate = Partial<z.infer<typeof profile>>;
export const stages = [
  "Discovered",
  "Shortlisted",
  "Applied",
  "Screening",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
  "Closed",
] as const;
export const intents = [
  "Direct application",
  "Internship request",
  "Referral request",
  "Recruiter introduction",
  "Hiring manager introduction",
  "Follow-up",
  "Assessment clarification",
  "Application status inquiry",
  "Assessment submission",
] as const;
export const statuses = [
  "User supplied",
  "Published in source",
  "Unverified",
  "Verified manually",
  "Replied",
  "Bounced",
  "Do not contact",
  "Invalid",
] as const;
export const blocked = (s: string) => statuses.slice(4).some((v) => v === s);
export const list = (s = "") =>
  s
    .split(/[,;|\n]/)
    .map((v) => v.trim())
    .filter(Boolean);
export const norm = (s = "") => s.toLowerCase().replace(/[\s._-]/g, "");
const aliases: Record<string, string> = {
  js: "javascript",
  reactjs: "react",
  nodejs: "node",
  postgresql: "postgres",
  expressjs: "express",
  ts: "typescript",
};
export const skill = (s: string) => aliases[norm(s)] || norm(s);
export function money(s: string) {
  const m = s
    .replaceAll(",", "")
    .match(
      /(?:₹|INR\s*)?(\d+(?:\.\d+)?)(k)?(?:\s*[-–]\s*(\d+(?:\.\d+)?)(k)?)?\s*(LPA|lakhs? annually|\/month|per month|monthly|\/year)/i,
    );
  if (!m || /USD|\$|EUR/i.test(s)) return null;
  const lakh = /^l/i.test(m[5]);
  return {
    currency: "INR",
    period: /month/i.test(m[5]) ? "month" : "year",
    low: +m[1] * (lakh ? 100000 : m[2] ? 1000 : 1),
    high: m[3] ? +m[3] * (lakh ? 100000 : m[4] ? 1000 : 1) : undefined,
  };
}

// Requisitions can cover multiple postings. Never infer identity from one alone.
export function corroborates(a: JobInput, b: JobInput) {
  return norm(a.title) === norm(b.title) &&
    !!norm(a.location) && norm(a.location) === norm(b.location) &&
    (!a.type || !b.type || norm(a.type) === norm(b.type));
}
export function match(p: Candidate, j: JobInput) {
  const failed: string[] = [],
    passed: string[] = [],
    unknown: string[] = [];
  function rule(label: string, known: unknown, ok: boolean) {
    if (!known) unknown.push(label);
    else (ok ? passed : failed).push(label);
  }
  rule(
    "Batch " + j.batches,
    p.year && j.batches,
    j.batches.match(/\d{4}/g)?.includes(p.year || "") || false,
  );
  const delta = +j.cutoff - Number(p.cgpa);
  rule(
    "CGPA minimum " +
      j.cutoff +
      (delta > 0 ? " · " + delta.toFixed(2) + " below" : ""),
    p.cgpa && j.cutoff && (!p.scale || +p.scale === 10),
    delta <= 0,
  );
  const degrees = j.degree
    .split(/[,;/]|\bor\b/i)
    .map(norm)
    .filter(Boolean);
  const degreeMatch = degrees.some((d) => norm(p.degree).includes(d));
  rule(
    "Degree " + j.degree,
    j.degree &&
      p.degree &&
      (degreeMatch ||
        degrees.every((d) =>
          ["btech", "mtech", "be", "bca", "mca", "bsc"].includes(d),
        )),
    degreeMatch,
  );
  const exp = (j.min || j.max) && p.years,
    fits =
      (!j.min || Number(p.years) >= +j.min) &&
      (!j.max || Number(p.years) <= +j.max);
  rule(
    "Experience " + (j.min || "0") + "–" + (j.max || "∞") + " years",
    exp,
    fits,
  );
  for (const [label, a, b] of [
    ["Availability", j.joining, p.availability],
    ["Relocation", j.restriction, p.relocate],
  ])
    if (a)
      rule(
        label + " " + a,
        b &&
          (norm(b) === norm(a) ||
            norm(b) === "no" ||
            (label === "Relocation" && norm(b) === "yes")),
        norm(b) !== "no",
      );
  const have = list([p.skills, p.technologies].join(",")).map(skill),
    need = list(j.skills);
  const matched = need.filter((s) => have.includes(skill(s))),
    missing = need.filter((s) => !have.includes(skill(s)));
  const overlap = (a = "", b = "") =>
    list(a).some((v) => norm(b).includes(norm(v)));
  const loc = [
    p.locations && j.location ? +overlap(p.locations, j.location) : null,
    p.modes && j.mode ? +overlap(p.modes, j.mode) : null,
  ].filter((v) => v !== null);
  const pay = money(j.pay),
    floor = pay?.period === "month" ? p.stipend : p.salary;
  const components: { name: string; weight: number; value: number | null }[] =
    [];
  function part(name: string, weight: number, factor: number | null) {
    components.push({
      name,
      weight,
      value: factor === null ? null : Math.round(factor * weight * 10) / 10,
    });
  }
  part(
    "Skills",
    35,
    have.length && need.length ? matched.length / need.length : null,
  );
  part(
    "Role",
    20,
    p.roles || (p.types && j.type)
      ? [
          ...(p.roles ? [+overlap(p.roles, j.title)] : []),
          ...(p.types && j.type ? [+overlap(p.types, j.type)] : []),
        ].reduce((a, b) => a + b, 0) /
          Number((p.roles ? 1 : 0) + (p.types && j.type ? 1 : 0))
      : null,
  );
  part(
    "Location & mode",
    15,
    loc.length ? loc.reduce((a, b) => a + b) / loc.length : null,
  );
  part("Experience", 10, exp ? +fits : null);
  part(
    "Freshness",
    10,
    j.published
      ? Math.max(
          0,
          Math.min(1, 1 - (Date.now() - Date.parse(j.published)) / 2592000000),
        )
      : null,
  );
  part("Pay", 10, pay && floor ? +(pay.low >= +floor) : null);
  const coverage = components.reduce(
    (n, c) => n + (c.value === null ? 0 : c.weight),
    0,
  );
  return {
    score: coverage
      ? Math.round(
          (100 * components.reduce((n, c) => n + (c.value || 0), 0)) / coverage,
        )
      : null,
    coverage,
    components,
    matched,
    missing,
    passed,
    failed,
    unknown,
    pay,
    eligibility: failed.length
      ? "Ineligible"
      : unknown.length
        ? "Needs review"
        : "Eligible",
  };
}
