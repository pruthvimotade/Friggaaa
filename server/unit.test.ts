import { test, expect } from "vitest";
import { analyze } from "./parse";
import { job, match, money, skill } from "../shared/domain";
import { followable, identify } from "./jobs";

const base = { company: "Example", title: "Backend", location: "Pune", skills: "SQL" };
const person = { name: "Asha", cgpa: "8.38", skills: "SQL", locations: "Pune" };
const received = "2026-12-17T13:20:00+05:30";
const zone = "Asia/Kolkata";
const mail = { body: "Complete assessment within 72 hours" };

test("T04 hard cutoff", () => {
  const m = match(person, job.parse({ ...base, cutoff: "8.5" }));
  expect(m.eligibility).toBe("Ineligible");
  expect(m.failed.join()).toContain("0.12");
});

test("T05 unknown evidence", () => {
  const m = match(person, job.parse(base));
  expect(m.pay).toBeNull();
  expect(m.eligibility).toBe("Needs review");
  expect(m.coverage).toBe(50);
});

test("T10 replied and bounced suppressed", () => {
  const a = { stage: "Applied", updatedAt: "2020-01-01" };
  expect(followable(a, [], [], 7)).toBe(true);
  for (const status of ["Bounced", "Replied", "Do not contact"])
    expect(followable(a, [{ status }], [], 7)).toBe(false);
});

test("T12 elapsed hours and absolute IST", () => {
  for (const text of [mail.body, "Submit by 20 December 2026 at 1:20 PM IST"])
    expect(analyze(text, received, zone).due).toBe("2026-12-20T07:50:00.000Z");
});

test("T13 ambiguous and conflicting deadlines", () => {
  for (const s of [
    "Sunday evening",
    "within 24 hours or within 48 hours",
    "before 11:59 PM",
  ])
    expect(analyze(s, received, zone).review).toBe(true);
});

test("aliases, cities and monetary periods", () => {
  expect(skill("Java")).not.toBe(skill("JS"));
  expect(skill("Node JS")).toBe(skill("Node.js"));
  expect(money("8–12 LPA")?.high).toBe(1200000);
  expect(money("₹30k/month")?.low).toBe(30000);
  expect(
    match(person, job.parse({ ...base, location: "Mumbai, Pune" })).score,
  ).toBe(100);
});

test("relative local times and business days", () => {
  expect(analyze("Due tomorrow at 5 PM", received, zone).due).toBe(
    "2026-12-18T11:30:00.000Z",
  );
  expect(analyze("within three business days", received, zone).due).toBe(
    "2026-12-22T07:50:00.000Z",
  );
});

const listing = job.parse({
  ...base, source: "Greenhouse · lake", externalId: "7", req: "R1",
  url: "https://example.org/jobs/7",
});
const saved = { key: "legacy", title: listing.title, facts: listing, refs: [listing] };

test("stable board ID keeps a legacy key after a role correction", () => {
  const found = identify("lake", { ...listing, title: "Backend II" }, [saved]);
  expect(found.existing?.key).toBe("legacy");
});

test.each([
  { title: "Analyst", source: "CSV", externalId: "" },
  { location: "Mumbai", source: "CSV", externalId: "" },
  { externalId: "8" },
  { req: "R2" },
])("conflicting vacancy evidence stays separate %#", changes => {
  const found = identify("lake", { ...listing, ...changes }, [saved]);
  expect(found.existing).toBeUndefined();
  expect(found.similar?.key).toBe("legacy");
});

test("corroborated cross-board matches reject ambiguous candidates", () => {
  const incoming = { ...listing, source: "CSV", externalId: "", url: "" };
  expect(identify("lake", incoming, [saved]).existing?.key).toBe("legacy");
  expect(identify("lake", incoming, [saved, { ...saved, key: "other" }]).existing)
    .toBeUndefined();
});
