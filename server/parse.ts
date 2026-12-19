import { createHash } from "node:crypto";
import { DateTime } from "luxon";
export const hash = (...parts: unknown[]) =>
  createHash("sha256").update(JSON.stringify(parts)).digest("hex");
export function extract(raw: string) {
  const get = (r: RegExp) => raw.match(r)?.[1]?.trim() || "";
  const field = (s: string) =>
    get(new RegExp("^(?:" + s + ")\\s*[:–-]\\s*([^\\n]+)", "im"));
  const kind = /course|webinar|career tips|advice|bootcamp/i.test(raw)
    ? "Irrelevant"
    : /repost|reshare/i.test(raw)
      ? "Needs verification"
      : /referral/i.test(raw)
        ? "Referral"
        : /hiring|openings?|looking for|vacanc/i.test(raw)
          ? "Hiring"
          : "Needs verification";
  const numbered = [...raw.matchAll(/^\s*(?:\d+[.)]|[-•])\s+([^\n]+)/gm)]
    .map((m) => m[1].trim())
    .filter((t) =>
      /engineer|intern|developer|analyst|trainee|designer|sde/i.test(t),
    );
  const titles = numbered.length
    ? numbered
    : (
        field("roles?|titles?") ||
        get(/(?:hiring|looking for|openings? for)[: ]+([^\n!]+)/i)
      ).split(/\s*(?:,| & | and )\s*/);
  const many = titles.length > 1;
  const range = raw.match(/(\d+)\s*[-–]\s*(\d+)\s*years/i);
  const company =
    field("company|employer") ||
    get(/^([\w &.-]+?) (?:is hiring|is looking for)/im) ||
    get(/hiring .+? at ([\w &.-]+)/i);
  const route = get(
    /(?:apply|send|resume|cv|applications?|contact)[^@\n]{0,65}?\b([\w.+-]+@[\w.-]+\.\w+)/i,
  );
  return {
    kind,
    rows: titles
      .slice(0, 30)
      .map((title) => ({
        company,
        title: title.replace(/ at .*/i, "").replace(/Interns$/i, "Intern"),
        postId: hash(raw.trim()),
        description: raw,
        location:
          field("locations?") ||
          get(/\b(Pune|Mumbai|Hyderabad|Bengaluru|Pan India)\b/i),
        type: /intern/i.test(title) ? "Internship" : field("type"),
        mode: get(/(remote|hybrid|on.site|work from office)/i),
        skills: many ? "" : field("(?:required )?skills"),
        preferred: many ? "" : field("preferred(?: skills)?"),
        batches: many
          ? ""
          : field("(?:eligible )?batch(?:es)?|years? of graduation"),
        degree: many ? "" : field("degree"),
        cutoff: many
          ? ""
          : get(
              /^(?!.*preferred).*?cgpa\s*(?:[:>=-]|of|minimum|\s)*([\d.]+)/im,
            ),
        min: many
          ? ""
          : range?.[1] ||
            get(/minimum (\d+) years/i) ||
            (/freshers?|no (?:prior )?experience/i.test(raw) ? "0" : ""),
        max: many ? "" : range?.[2] || "",
        pay: many
          ? ""
          : field("stipend|salary|compensation|ctc") ||
            get(
              /((?:INR |₹)?[\d,]+(?:[-–]\d+)?k?\s*(?:LPA|lakhs annually|per month|\/month)|(?:un)?paid internship)/i,
            ),
        duration: field("duration"),
        deadline: field("deadline|apply by"),
        email: route,
        apply: get(/apply[^\n]*?(https?:\/\/[^\s]+)/i),
        instructions: get(/^(.*(?:apply|send your|submit your).*)$/im),
        poster: field("poster"),
        published: field("published"),
        source: "Hiring post",
      })),
  };
}
export function analyze(body: string, received: string, zone: string) {
  const start = DateTime.fromISO(received, { zone });
  if (!start.isValid) throw new Error("Invalid timestamp");
  const patterns: Record<string, RegExp> = {
    Bounce: /undeliverable|delivery failure/i,
    Rejection: /unfortunately|regret|not selected/i,
    Assessment: /assessment|assignment|coding test/i,
    Interview: /interview/i,
    Offer: /offer letter|pleased to offer/i,
    Acknowledgment: /application received|thank you for applying/i,
    Question: /\?/,
    Update: /application|hiring/i,
  };
  const category =
    Object.keys(patterns).find((k) => patterns[k].test(body)) || "Unrelated";
  const found = [
    ...body.matchAll(
      /within\s+(\d+|three)\s+(business days?|hours?|days?)|(\d{1,2} [a-z]+ \d{4}) (?:at )?(\d{1,2}(?::\d{2})? ?[ap]m) (IST|UTC)|(?:tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?: at \d{1,2}(?::\d{2})? ?[ap]m| evening)?|before \d{1,2}:\d\d ?[ap]m/gi,
    ),
  ];
  const m = found[0];
  let due: DateTime | undefined;
  if (found.length === 1 && m[1]) {
    let n = m[1].toLowerCase() === "three" ? 3 : +m[1];
    if (n <= 10000 && n > 0) {
      if (/^business/i.test(m[2])) {
        due = start;
        while (n) {
          due = due.plus({ days: 1 });
          if (due.weekday <= 5) n--;
        }
      } else due = start.plus(/^hour/i.test(m[2]) ? { hours: n } : { days: n });
    }
  } else if (found.length === 1 && m[3]) {
    due = DateTime.fromFormat(
      m[3] + " " + m[4].replace(/\s/g, ""),
      "d MMMM yyyy " + (m[4].includes(":") ? "h:mma" : "ha"),
      {
        zone: m[5].toUpperCase() === "IST" ? "Asia/Kolkata" : "UTC",
        locale: "en",
      },
    );
  }
  if (m && found.length === 1 && /^tomorrow at/i.test(m[0])) {
    const time = m[0].split(/ at /i)[1].replace(/\s/g, "");
    const parsed = DateTime.fromFormat(
      time,
      time.includes(":") ? "h:mma" : "ha",
      { zone, locale: "en" },
    );
    if (parsed.isValid)
      due = start
        .plus({ days: 1 })
        .set({
          hour: parsed.hour,
          minute: parsed.minute,
          second: 0,
          millisecond: 0,
        });
  }
  const evidence =
    body
      .split("\n")
      .find((l) =>
        /within|submit|deadline|complete|scheduled|due|before/i.test(l),
      )
      ?.slice(0, 300) || "";
  return {
    category,
    due: due?.toUTC().toISO() || "",
    original: found.map((f) => f[0]).join(", ") || evidence,
    evidence,
    review: !due?.isValid,
    link: body.match(/https?:\/\/\S+/)?.[0] || "",
    duration: body.match(/\d+ minutes?/i)?.[0] || "",
    received: start.toUTC().toISO(),
    zone,
  };
}
