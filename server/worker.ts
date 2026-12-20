import { z } from "zod";
import { contactLimit } from "./recruiting";
import { Source, Run, Search, Usage, Suggestion } from "./db";
import { finishSnapshot, ingest } from "./jobs";
import { hash } from "./parse";
import { collect, providerOf, searchAccess, searchLimit, searchPosts, Throttled } from "./providers";
export { board, collect, fixture } from "./providers";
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

export function limitFor(provider: string) {
  if (provider === "Hunter" || provider === "Apollo") return contactLimit(provider);
  return provider === "Brave" ? searchLimit() : 500;
}
const day = () => new Date().toISOString().slice(0, 10);

export async function budget(provider: string) {
  const usage = await Usage.findOne({ key: provider });
  const limit = limitFor(provider);
  const used = usage?.day === day() ? usage.count : 0;
  return { provider, limit, remaining: Math.max(0, limit - used), cooldown: usage?.cooldown };
}

// Count every attempted HTTP request, including pagination and retries.
export async function reserve(provider: string) {
  const today = day();
  await Usage.updateOne({ key: provider }, {
    $setOnInsert: { day: today, count: 0 },
  }, { upsert: true });
  await Usage.updateOne({ key: provider, day: { $lt: today } },
    { $set: { day: today, count: 0 } });
  const result = await Usage.updateOne({
    key: provider, day: today, count: { $lt: limitFor(provider) },
    $or: [{ cooldown: { $exists: false } }, { cooldown: { $lte: new Date() } }],
  }, { $inc: { count: 1 } });
  if (!result.matchedCount) throw Error("Provider paused");
}

async function schedule(start: number) {
  for (const table of [Source, Search]) {
    const search = table === Search;
    if (search && searchAccess()) continue;
    const due = await table.find({
      ...(search ? { enabled: true } : {}),
      hours: { $gt: 0 }, next: { $lte: new Date(start) },
    }).sort({ priority: -1 });
    for (const item of due) {
      const source = search ? "search:" + item.key : item.key;
      await enqueue(source, String(+item.next));
      await table.updateOne({ key: item.key, next: item.next, hours: item.hours },
        { next: new Date(start + item.hours * 3600000) });
    }
  }
}

const safeErrors = new Set([
  "Simulated unavailable", "Blocked or missing", "Rate limited",
  "Response too large", "Invalid response", "Page limit reached",
  "Search disabled", "Provider paused", "Query too long",
  "Missing Brave credentials", "Storage permission required", "Search budget disabled",
]);

export async function tick() {
  const start = Date.now();
  await schedule(start);
  const lease = () => new Date(Date.now() + 60000);
  const r = await Run.findOneAndUpdate(
    { $or: [
      { state: { $in: ["Queued", "Retry"] }, after: { $lte: new Date() } },
      { state: { $in: ["Running", "Publishing"] }, lease: { $lte: new Date() } },
    ] },
    { $inc: { attempt: 1 }, state: "Running", lease: lease() },
    { new: true, sort: { after: 1 } },
  );
  if (!r) return;
  const provider = providerOf(r.source);
  const search = provider === "Brave";
  const table = search ? Search : Source;
  const target = { key: search ? r.source.slice(7) : r.source };
  const lock = { key: r.key, state: "Running", attempt: r.attempt };
  const owned = () => ({ ...lock, lease: { $gt: new Date() } });
  async function renew() {
    const result = await Run.updateOne(owned(), { lease: lease() });
    if (!result.matchedCount) throw Error("Lease lost");
  }
  async function authorizedSearch() {
    const item = await Search.findOne({ ...target, enabled: true });
    if (!item) throw Error("Search disabled");
    if (searchAccess()) throw Error(searchAccess());
    return item;
  }
  const beforeRequest = async () => {
    await renew();
    if (search) await authorizedSearch();
    await reserve(provider);
  };
  let added = 0, rejected = 0, fetched = 0, possible = 0;
  try {
    if (search) {
      const item = await authorizedSearch();
      const links = await searchPosts(item.data, beforeRequest);
      fetched = links.length;
      for (const url of links) {
        await renew();
        await authorizedSearch();
        const saved = await Suggestion.updateOne({ key: hash(url) }, {
          $setOnInsert: { url, search: target.key, status: "Pending" },
          $set: { lastSeen: new Date() },
        }, { upsert: true });
        added += saved.upsertedCount;
      }
    } else {
      const rows = await collect(r.source, beforeRequest);
      fetched = rows.length;
      for (const row of rows) {
        await renew();
        try {
          const result = await ingest(row, { board: r.source, run: r.key });
          if (!result.duplicate) added++;
          if (result.possible) possible++;
        } catch (err) {
          if (err instanceof z.ZodError) rejected++;
          else throw err;
        }
      }
    }
    // Fence even empty snapshots. Cancellation wins until publication begins.
    const claimed = await Run.updateOne(owned(), { state: "Publishing", lease: lease() });
    if (!claimed.matchedCount) return;
    lock.state = "Publishing";
    if (!rejected && !search && provider !== "Simulation")
      await finishSnapshot(r.source, r.key);
    const done = await Run.updateOne(owned(), {
      state: rejected ? "Partial" : "Succeeded",
      result: { fetched, added, updated: fetched - added - rejected, rejected, possible },
      error: "", duration: Date.now() - start,
    });
    if (!done.matchedCount) return;
    await table.updateOne(target, rejected ? { error: "Incomplete scan" } :
      { last: new Date(), checkpoint: r.key, error: "" });
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    const error = e instanceof z.ZodError || e instanceof SyntaxError
      ? "Invalid response" : safeErrors.has(message) ? message : "Unavailable";
    const delay = Math.max(60000 * 2 ** Math.min(r.attempt, 8),
      e instanceof Throttled ? e.seconds * 1000 : 0);
    let after = new Date(Date.now() + delay);
    const paused = error === "Provider paused";
    if (paused) {
      const usage = await budget(provider);
      after = usage.remaining && usage.cooldown
        ? usage.cooldown : new Date(Date.parse(day()) + 86400000);
    }
    const retry = paused || (["Unavailable", "Rate limited"].includes(error) && r.attempt < 3);
    const failed = await Run.updateOne(owned(), {
      state: retry ? "Retry" : "Failed", error, after,
      ...(paused ? { $inc: { attempt: -1 } } : {}),
      duration: Date.now() - start,
    });
    if (!failed.matchedCount) return;
    if (e instanceof Throttled && await table.exists(target))
      await Usage.updateOne({ key: provider }, { $max: { cooldown: after } });
    await table.updateOne(target, { error, ...(!retry ? { hours: 0 } : {}) });
  }
}
