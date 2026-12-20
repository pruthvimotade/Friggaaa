import { afterEach, expect, test, vi } from "vitest";
import { deflateSync } from "node:zlib";
import { job } from "../shared/domain";
import { analyzeFit, offlineFit, snapshot } from "./intelligence";
import { parseResumePdf } from "./resumePdf";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const version = snapshot({
  name: "Web", reviewed: true, content: "Server-side JS APIs",
  projects: [{ url: "https://github.com/example/demo", evidence: "Used SQL for reports" }],
});
const role = job.parse({
  title: "Backend", company: "Lake", skills: "JavaScript, SQL, Java", cutoff: "8.5",
});
const candidate = { cgpa: "8.38" };

test("extracts compressed literal and array text without retaining PDF instructions", () => {
  const bytes = deflateSync(Buffer.from("BT (SQL) Tj [(Java) -10 (Script)] TJ ET"));
  const pdf = Buffer.concat([
    Buffer.from("%PDF-1.4\n1 0 obj\n<< /Filter /FlateDecode >>\nstream\n"),
    bytes, Buffer.from("\nendstream\nendobj\n%%EOF"),
  ]);
  expect(parseResumePdf(pdf)).toBe("SQL\nJavaScript");
});

test("invalid, encrypted, oversized and image-only files require manual review", () => {
  for (const file of [Buffer.from("bad"), Buffer.alloc(2097153),
    Buffer.from("%PDF-1.7 /Encrypt %%EOF"), Buffer.from("%PDF-1.4\n%%EOF")])
    expect(() => parseResumePdf(file)).toThrow();
});

test("versions are idempotent, independent and require reviewed evidence", () => {
  expect(snapshot(version).key).toBe(version.key);
  expect(snapshot({ ...version, content: "Edited" }).key).not.toBe(version.key);
  expect(() => snapshot({ ...version, reviewed: false })).toThrow();
  expect(() => snapshot({ ...version, projects: [{ url: "https://github.com.example.org/a/b", evidence: "SQL" }] })).toThrow();
});

test("offline fit preserves cutoff, distinguishes Java and JS and maps project evidence", () => {
  const fit = offlineFit(version, candidate, role);
  expect(fit.eligibility).toBe("Ineligible");
  expect(fit.failed.join()).toContain("0.12");
  expect(fit.supported).toEqual(["JavaScript"]);
  expect(fit.gaps).toEqual(["SQL", "Java"]);
  expect(fit.overlap).toContain("backend");
  expect(fit.projects[0].matches).toEqual(["SQL"]);
  expect(fit.recommendations[0]).toContain("github.com/example/demo");
  expect(fit.questions[0]).toContain("Lake");
});

function localAI() {
  vi.stubEnv("AI_PROVIDER", "ollama");
  vi.stubEnv("OLLAMA_MODEL", "chat");
  vi.stubEnv("OLLAMA_EMBED_MODEL", "embed");
  const http = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", http);
  return http;
}

test("local AI needs opt-in and invalid embeddings fall back to offline", async () => {
  const http = localAI();
  await analyzeFit(version, candidate, role, false);
  expect(http).not.toHaveBeenCalled();
  http.mockResolvedValueOnce(Response.json({ embeddings: [[0], [1]] }));
  expect((await analyzeFit(version, candidate, role, true)).mode).toMatch(/offline/);
});

test("semantic similarity cannot override eligibility", async () => {
  const http = localAI();
  http.mockResolvedValueOnce(Response.json({ embeddings: [[1, 0], [1, 0]] }))
    .mockResolvedValueOnce(Response.json({ message: { content: "Check the minimum CGPA." } }));
  const fit = await analyzeFit(version, candidate, role, true);
  expect(fit).toMatchObject({ similarity: 100, eligibility: "Ineligible", explanation: "Check the minimum CGPA." });
  expect(http.mock.calls.every(([url]) => String(url).startsWith("http://127.0.0.1:11434/"))).toBe(true);
});
