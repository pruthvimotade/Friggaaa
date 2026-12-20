import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { searchPosts } from "./providers";
import { collect } from "./worker";

const http = vi.fn<typeof fetch>();
beforeEach(() => {
  http.mockReset().mockRejectedValue(Error("Unexpected request"));
  vi.stubGlobal("fetch", http);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("legacy board tokens still use the fixed Greenhouse host", async () => {
  http.mockResolvedValueOnce(Response.json({
    jobs: [{
      id: 7, title: "Engineer", company_name: "Lake",
      absolute_url: "https://job-boards.greenhouse.io/lake/jobs/7",
      first_published: "2026-12-02T00:00:00Z",
    }],
  }));
  expect(await collect("lake")).toMatchObject([
    { company: "Lake", externalId: "7", published: "2026-12-02" },
  ]);
  expect(String(http.mock.calls[0][0])).toBe(
    "https://boards-api.greenhouse.io/v1/boards/lake/jobs?content=true",
  );
  expect(http.mock.calls[0][1]).toMatchObject({
    redirect: "error", signal: expect.any(AbortSignal),
  });
});

test.each(["../lake", "lever:../lake", "ashby:lake?x=1", "https://example.org"])(
  "invalid board %s never sends a request", async (source) => {
    await expect(collect(source)).rejects.toThrow();
    expect(http).not.toHaveBeenCalled();
  },
);

test.each([302, 403, 429])("HTTP %i is not an empty snapshot", async (status) => {
  http.mockResolvedValueOnce(new Response("", {
    status, headers: { Location: "https://example.org" },
  }));
  await expect(collect("lake")).rejects.toThrow(
    status === 429 ? /rate limited/i : /blocked|unavailable|redirect/i,
  );
  expect(http).toHaveBeenCalledTimes(1);
});

test("malformed jobs fail the snapshot", async () => {
  http.mockResolvedValueOnce(Response.json({ jobs: [{ id: null }] }));
  await expect(collect("lake")).rejects.toThrow();
});
test("stream byte limit applies without content-length", async () => {
  http.mockResolvedValueOnce(new Response(new Uint8Array(12_000_001)));
  await expect(collect("lake")).rejects.toThrow(/too large/i);
});

const lever = (id: number) => ({
  id: String(id), text: "Backend", categories: { location: "Pune" },
  hostedUrl: "https://jobs.lever.co/lake/" + id,
  applyUrl: "https://jobs.lever.co/lake/" + id + "/apply",
});
test("Lever uses bounded skip/limit pages and retains application URLs", async () => {
  http.mockImplementation(async (input) => {
    const url = new URL(String(input));
    expect(url.origin + url.pathname).toBe("https://api.lever.co/v0/postings/lake");
    const limit = Number(url.searchParams.get("limit"));
    expect(limit).toBeGreaterThan(0);
    expect(limit).toBeLessThanOrEqual(100);
    const offset = Number(url.searchParams.get("skip"));
    expect(offset).toBe((http.mock.calls.length - 1) * limit);
    return Response.json(Array.from({ length: Math.min(limit, 101 - offset) },
      (_, i) => lever(offset + i)));
  });
  const rows = await collect("lever:lake");
  expect(rows).toHaveLength(101);
  expect(rows[100]).toMatchObject({ externalId: "100", apply: lever(100).applyUrl });
});

test("Lever rejects a malformed second page without returning a partial list", async () => {
  http.mockImplementation(async (input) => {
    const size = Number(new URL(String(input)).searchParams.get("limit"));
    return Response.json(http.mock.calls.length === 1
      ? Array.from({ length: size }, (_, i) => lever(i))
      : { error: "not an array" });
  });
  await expect(collect("lever:lake")).rejects.toThrow();
  expect(http).toHaveBeenCalledTimes(2);
});

test("Ashby omits direct-link-only jobs and preserves publication date", async () => {
  const job = {
    title: "Engineer", location: "Pune", employmentType: "FullTime",
    publishedAt: "2026-12-01T10:00:00Z", descriptionPlain: "SQL",
    jobUrl: "https://jobs.ashbyhq.com/lake/abc",
    applyUrl: "https://jobs.ashbyhq.com/lake/abc/application",
  };
  http.mockResolvedValueOnce(Response.json({ jobs: [
    { ...job, isListed: true },
    { ...job, jobUrl: job.jobUrl + "2", isListed: false },
  ] }));
  expect(await collect("ashby:lake")).toMatchObject([
    { title: "Engineer", published: "2026-12-01", url: job.jobUrl },
  ]);
  expect(new URL(String(http.mock.calls[0][0])).origin).toBe("https://api.ashbyhq.com");
});

test("simulations never contact a provider", async () => {
  expect(await collect("fixture")).toHaveLength(1);
  await expect(collect("failure")).rejects.toThrow(/simulated/i);
  expect(http).not.toHaveBeenCalled();
});

const query = {
  intent: "hiring", role: "Engineer", location: "Pune",
  candidate: "graduate", exclude: "training", days: 7,
};
test.each([
  ["", "true", "10", /credentials/i],
  ["stub", "false", "10", /permission/i],
  ["stub", "true", "0", /budget/i],
] as const)("index guard %#: no HTTP before authorization", async (key, rights, budget, reason) => {
  vi.stubEnv("BRAVE_SEARCH_API_KEY", key);
  vi.stubEnv("BRAVE_STORAGE_ALLOWED", rights);
  vi.stubEnv("BRAVE_DAILY_LIMIT", budget);
  await expect(searchPosts(query)).rejects.toThrow(reason);
  expect(http).not.toHaveBeenCalled();
});

test("authorized search returns deduplicated post links only, without following them", async () => {
  vi.stubEnv("BRAVE_SEARCH_API_KEY", "stub");
  vi.stubEnv("BRAVE_STORAGE_ALLOWED", "true");
  vi.stubEnv("BRAVE_DAILY_LIMIT", "1");
  http.mockResolvedValueOnce(Response.json({ web: { results: [
    "https://www.linkedin.com/posts/lake-7?tracking=1",
    "https://linkedin.com/posts/lake-7/",
    "https://linkedin.com/jobs/7",
    "https://www.linkedin.com.example.org/posts/7",
    "https://www.linkedin.com/in/person",
  ].map(url => ({ url, description: "discard" })) } }));
  const reserve = vi.fn(async () => {});
  expect(await searchPosts(query, reserve)).toEqual(["https://www.linkedin.com/posts/lake-7"]);
  expect(reserve).toHaveBeenCalledTimes(1);
  expect(http).toHaveBeenCalledTimes(1);
  const url = new URL(String(http.mock.calls[0][0]));
  expect(url.origin).toBe("https://api.search.brave.com");
  expect(url.href).not.toContain("stub");
});

test("incomplete board metadata cannot look like a complete absence", async () => {
  http.mockResolvedValueOnce(Response.json({ jobs: [], meta: { total: 2 } }));
  await expect(collect("lake")).rejects.toThrow(/invalid response/i);
});
