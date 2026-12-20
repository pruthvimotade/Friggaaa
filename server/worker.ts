import { load } from "cheerio";
import { z } from "zod";
import { Source, Run } from "./db";
import { ingest } from "./jobs";
import { hash } from "./parse";
export const board = z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/);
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
export async function collect(source: string) {
  if (source === "fixture") return fixture();
  if (source === "failure") throw Error("Simulated unavailable");
  const token = board.parse(source);
  const resp = await fetch(
    "https://boards-api.greenhouse.io/v1/boards/" +
      token +
      "/jobs?content=true",
    { redirect: "error", signal: AbortSignal.timeout(12000) },
  );
  if (!resp.ok)
    throw Error(
      [401, 403, 404].includes(resp.status)
        ? "Blocked or missing"
        : resp.status === 429
          ? "Rate limited"
          : "Unavailable",
    );
  let size = 0;
  const chunks = [];
  for await (const part of resp.body! as any) {
    size += part.length;
    if (size > 12000000) throw Error("Response too large");
    chunks.push(part);
  }
  const data = z
    .object({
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
    .parse(JSON.parse(Buffer.concat(chunks).toString()));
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
export async function enqueue(
  source: string,
  slot = crypto.randomUUID() as string,
) {
  const key = hash(source, slot);
  return Run.findOneAndUpdate(
    { key },
    {
      $setOnInsert: { source, state: "Queued", attempt: 0, after: new Date() },
    },
    { upsert: true, new: true },
  );
}
export async function tick() {
  const start = Date.now();
  for (const s of await Source.find({
    hours: { $gt: 0 },
    next: { $lte: new Date() },
  }).sort({ priority: -1 })) {
    await enqueue(s.key, String(+s.next));
    s.next = new Date(start + s.hours * 3600000);
    await s.save();
  }
  const r = await Run.findOneAndUpdate(
    {
      $or: [
        { state: { $in: ["Queued", "Retry"] }, after: { $lte: new Date() } },
        { state: "Running", lease: { $lte: new Date() } },
      ],
    },
    { $inc: { attempt: 1 }, state: "Running", lease: new Date(start + 60000) },
    { new: true, sort: { after: 1 } },
  );
  if (!r) return;
  const lock = { key: r.key, state: "Running", attempt: r.attempt };
  let added = 0,
    rejected = 0;
  try {
    const rows = await collect(r.source);
    for (const row of rows) {
      if (
        !(await Run.updateOne(lock, { lease: new Date(Date.now() + 60000) }))
          .matchedCount
      )
        return;
      try {
        if (!(await ingest(row)).duplicate) added++;
      } catch (err) {
        if (err instanceof z.ZodError) rejected++;
        else throw err;
      }
    }
    await Run.updateOne(lock, {
      state: rejected ? "Partial" : "Succeeded",
      result: {
        fetched: rows.length,
        added,
        updated: rows.length - added - rejected,
        rejected,
      },
      error: "",
      duration: Date.now() - start,
    });
    await Source.updateOne({ key: r.source }, { last: new Date(), error: "" });
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    const error =
      e instanceof z.ZodError || e instanceof SyntaxError
        ? "Invalid response"
        : [
              "Simulated unavailable",
              "Blocked or missing",
              "Rate limited",
              "Response too large",
            ].includes(message)
          ? message
          : "Unavailable";
    const retry =
      ["Unavailable", "Rate limited"].includes(error) && r.attempt < 3;
    await Run.updateOne(lock, {
      state: retry ? "Retry" : "Failed",
      error,
      after: new Date(Date.now() + 60000 * 2 ** r.attempt),
      duration: Date.now() - start,
    });
    await Source.updateOne(
      { key: r.source },
      { error, ...(!retry ? { hours: 0 } : {}) },
    );
  }
}
