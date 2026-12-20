import { load } from "cheerio";
import { z } from "zod";

export const board = z.string().regex(/^(?:(?:lever|ashby):)?[a-zA-Z0-9_-]{1,60}$/);
export function providerOf(source: string) {
  if (source === "fixture" || source === "failure") return "Simulation";
  if (source.startsWith("search:")) return "Brave";
  if (source.startsWith("lever:")) return "Lever";
  if (source.startsWith("ashby:")) return "Ashby";
  return "Greenhouse";
}

export function fixture() {
  const $ = load(
    "<article><h2>Backend Engineer Intern</h2><address>Pune</address></article>",
  );
  return [
    {
      company: "Demo · Lake Labs",
      title: $("h2").text(),
      location: $("address").text(),
      source: "HTML fixture",
      externalId: "lake1",
    },
  ];
}

type Reserve = () => Promise<void>;
export class Throttled extends Error {
  constructor(public seconds: number) {
    super("Rate limited");
  }
}
export class ProcessingRestricted extends Error {}
export async function fetchJSON(url: string, reserve?: Reserve, headers?: Record<string, string>, method: "GET" | "POST" = "GET") {
  await reserve?.();
  const resp = await fetch(url, {
    redirect: "error", signal: AbortSignal.timeout(12000), headers, method,
  });
  if (resp.status === 429) {
    const raw = resp.headers.get("retry-after") || "";
    const seconds = Number(raw) || (Date.parse(raw) - Date.now()) / 1000;
    throw new Throttled(Math.min(86400, Math.max(60, Math.ceil(seconds || 120))));
  }
  if (resp.status === 451 && url.startsWith("https://api.hunter.io/v2/email-verifier?"))
    throw new ProcessingRestricted();
  if (!resp.ok)
    throw Error(resp.status >= 500 || resp.status === 408 ? "Unavailable" : "Blocked or missing");
  if (!resp.body) throw Error("Invalid response");
  let size = 0;
  const chunks = [];
  for await (const part of resp.body! as any) {
    size += part.length;
    if (size > 12000000) throw Error("Response too large");
    chunks.push(part);
  }

  return JSON.parse(Buffer.concat(chunks).toString()) as unknown;
}

async function greenhouse(token: string, reserve?: Reserve) {
  const response = await fetchJSON(
    "https://boards-api.greenhouse.io/v1/boards/" + token + "/jobs?content=true",
    reserve,
  );
  const data = z
    .object({
      meta: z.object({ total: z.number().int().nonnegative() }).optional(),
      jobs: z.array(
        z.object({
          id: z.number(),
          title: z.string(),
          absolute_url: z.string(),
          company_name: z.string().nullish(),
          location: z.object({ name: z.string() }).nullish(),
          requisition_id: z.string().nullish(),
          first_published: z.string().nullish(),
          content: z.string().nullish(),
        }),
      ),
    })
    .parse(response);
  if (data.meta && data.meta.total !== data.jobs.length)
    throw Error("Invalid response");
  return data.jobs.map((j) => ({
    company: j.company_name || token,
    title: j.title,
    source: "Greenhouse · " + token,
    externalId: String(j.id),
    req: j.requisition_id || "",
    url: j.absolute_url,
    apply: j.absolute_url,
    location: j.location?.name,
    published: j.first_published?.slice(0, 10),
    description: load(load(j.content || "").text())
      .text()
      .slice(0, 12000),
  }));
}

const https = z.url({ protocol: /^https$/ });
const leverPosting = z.object({
  id: z.string().min(1), text: z.string(), hostedUrl: https, applyUrl: https,
  descriptionPlain: z.string().nullish(),
  categories: z.object({
    location: z.string().nullish(), commitment: z.string().nullish(),
  }).optional(),
  workplaceType: z.string().optional(),
});

async function lever(token: string, reserve?: Reserve) {
  const limit = 100;
  const rows = [];
  const ids = new Set<string>();
  for (let page = 0; page < 10; page++) {
    const url = new URL("https://api.lever.co/v0/postings/" + token);
    url.search = new URLSearchParams({
      mode: "json", skip: String(page * limit), limit: String(limit),
    }).toString();
    const batch = z.array(leverPosting).max(limit).parse(await fetchJSON(url.href, reserve));
    for (const j of batch) {
      if (ids.has(j.id)) throw Error("Invalid response");
      ids.add(j.id);
      rows.push({
        source: "Lever · " + token, company: token, externalId: j.id,
        title: j.text, url: j.hostedUrl, apply: j.applyUrl,
        location: j.categories?.location || "", type: j.categories?.commitment || "",
        mode: j.workplaceType, description: j.descriptionPlain?.slice(0, 12000),
      });
    }
    if (batch.length < limit) return rows;
  }
  throw Error("Page limit reached");
}

async function ashby(token: string, reserve?: Reserve) {
  const result = await fetchJSON(
    "https://api.ashbyhq.com/posting-api/job-board/" + token + "?includeCompensation=true",
    reserve,
  );
  const { jobs } = z.object({
    jobs: z.array(z.object({
      isListed: z.boolean(), title: z.string(), jobUrl: https, applyUrl: https,
      location: z.string().nullish(), employmentType: z.string().optional(),
      workplaceType: z.string().optional(), publishedAt: z.iso.datetime({ offset: true }),
      descriptionPlain: z.string().optional(),
      compensation: z.object({ compensationTierSummary: z.string().nullish() }).nullish(),
    })),
  }).parse(result);
  return jobs.filter(j => j.isListed).map(j => ({
    source: "Ashby · " + token, company: token, title: j.title,
    externalId: new URL(j.jobUrl).pathname.split("/").filter(Boolean).at(-1),
    url: j.jobUrl, apply: j.applyUrl, published: j.publishedAt.slice(0, 10),
    location: j.location || "", type: j.employmentType, mode: j.workplaceType,
    description: j.descriptionPlain?.slice(0, 12000),
    pay: j.compensation?.compensationTierSummary || "",
  }));
}

export async function collect(source: string, reserve?: Reserve) {
  board.parse(source);
  if (source === "fixture") return fixture();
  if (source === "failure") throw Error("Simulated unavailable");
  if (source.startsWith("lever:")) return lever(source.slice(6), reserve);
  if (source.startsWith("ashby:")) return ashby(source.slice(6), reserve);
  return greenhouse(source, reserve);
}

export function searchAccess() {
  if (!process.env.BRAVE_SEARCH_API_KEY?.trim()) return "Missing Brave credentials";
  if (process.env.BRAVE_STORAGE_ALLOWED !== "true") return "Storage permission required";
  if (!searchLimit()) return "Search budget disabled";
  return "";
}
export function searchLimit() {
  const value = Number(process.env.BRAVE_DAILY_LIMIT);
  return Number.isSafeInteger(value) && value > 0 ? Math.min(value, 100) : 0;
}

export async function searchPosts(
  data: { intent: string; role: string; candidate: string; location: string; exclude: string; days: number },
  reserve?: Reserve,
) {
  const error = searchAccess();
  if (error) throw Error(error);
  const query = ["site:linkedin.com/posts", ...[data.intent, data.role, data.candidate, data.location]
    .filter(Boolean).map(s => '"' + s.replaceAll('"', "") + '"'),
    data.exclude ? '-"' + data.exclude.replaceAll('"', "") + '"' : ""].join(" ").trim();
  if (query.length > 400) throw Error("Query too long");
  const date = (offset: number) => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
  const params = new URLSearchParams({
    q: query, count: "20", freshness: data.days === 1 ? "pd" : date(data.days) + "to" + date(0),
  });
  const result = await fetchJSON("https://api.search.brave.com/res/v1/web/search?" + params,
    reserve, { "X-Subscription-Token": process.env.BRAVE_SEARCH_API_KEY! });
  const page = z.object({
    web: z.object({ results: z.array(z.object({ url: z.string() })).max(20) }).optional(),
  }).parse(result);
  const links = new Set<string>();
  for (const { url } of page.web?.results || []) {
    if (!URL.canParse(url)) continue;
    const u = new URL(url);
    if (u.origin !== "https://www.linkedin.com" && u.origin !== "https://linkedin.com") continue;
    if (u.username || u.password || !/^\/posts\/[\w-]+\/?$/.test(u.pathname)) continue;
    links.add("https://www.linkedin.com" + u.pathname.replace(/\/$/, ""));
  }
  return [...links];
}
