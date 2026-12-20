import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { companyDomain, contactLimit, lookup, Lookup, workEmail } from "./recruiting";
import { Throttled } from "./providers";

const http = vi.fn<typeof fetch>();
const reserve = vi.fn(async () => {});
const query: Lookup = {
  provider: "Hunter", company: "Lake", domain: "lake.example",
  action: "search", region: "Pune",
};
beforeEach(() => {
  http.mockReset();
  reserve.mockReset();
  vi.stubGlobal("fetch", http);
  for (const p of ["HUNTER", "APOLLO"]) {
    vi.stubEnv(p + "_API_KEY", "fixture-secret");
    vi.stubEnv(p + "_DAILY_LIMIT", "2");
  }
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("missing credentials, zero limits and exhausted reservations stop outbound traffic", async () => {
  vi.stubEnv("APOLLO_API_KEY", "");
  await expect(lookup({ ...query, provider: "Apollo" }, reserve)).rejects.toThrow(/disabled/);
  vi.stubEnv("HUNTER_DAILY_LIMIT", "0");
  expect(contactLimit("Hunter")).toBe(0);
  await expect(lookup(query, reserve)).rejects.toThrow(/disabled/);
  vi.stubEnv("HUNTER_DAILY_LIMIT", "2");
  reserve.mockRejectedValueOnce(Error("Provider paused"));
  await expect(lookup(query, reserve)).rejects.toThrow(/paused/);
  expect(http).not.toHaveBeenCalled();
});

test("domain discovery uses company and never exposes the credential in the URL", async () => {
  http.mockResolvedValueOnce(Response.json({ data: { domain: "WWW.Lake.example" } }));
  expect(await lookup({ ...query, action: "domain", domain: "" }, reserve))
    .toEqual({ domain: "lake.example", prospects: [] });
  const [url, options] = http.mock.calls[0];
  expect(String(url)).toContain("https://api.hunter.io/v2/domain-search?company=Lake");
  expect(String(url)).not.toContain("fixture-secret");
  expect(options).toMatchObject({ redirect: "error", headers: { "X-Api-Key": "fixture-secret" } });
  expect(reserve).toHaveBeenCalledTimes(1);
});

test("reject personal domains, mismatched mailboxes and malformed hosts", () => {
  expect(companyDomain("gmail.com")).toBe("");
  expect(companyDomain("lake.example/path")).toBe("");
  expect(workEmail("jobs@other.example", "lake.example")).toBe(false);
  expect(workEmail("jobs@lake.example", "lake.example")).toBe(true);
});

test("Hunter retains relevant company addresses once, with evidence and no phone", async () => {
  const row = {
    value: "HR@lake.example", position: "Recruiter", city: "Pune", confidence: 82,
    phone_number: "private", sources: [{ uri: "https://lake.example/careers" }],
  };
  http.mockResolvedValueOnce(Response.json({ data: { domain: "lake.example", emails: [
    row, { ...row, value: "hr@lake.example" }, { ...row, value: "name@gmail.com" },
    { ...row, value: "sales@lake.example", position: "Sales" },
    { ...row, value: "talent@lake.example", city: "Mumbai" },
  ] } }));
  const { prospects } = await lookup(query, reserve);
  expect(prospects).toMatchObject([{ email: "hr@lake.example", confidence: 82, reference: "lake.example" }]);
  expect(JSON.stringify(prospects)).not.toContain("private");
});

test("Apollo filters employers and roles and never infers an email", async () => {
  const row = { id: "a", title: "Talent acquisition", first_name: "Sam", organization: { name: "Lake" } };
  http.mockResolvedValueOnce(Response.json({ people: [
    row, { ...row, id: "b", organization: { name: "Elsewhere" } },
    { ...row, id: "c", title: "Engineer" },
  ] }));
  const result = await lookup({ ...query, provider: "Apollo" }, reserve);
  expect(result.prospects).toMatchObject([{ email: "", reference: "a", confidence: null }]);
  expect(http.mock.calls[0][1]?.method).toBe("POST");
  expect(new URL(String(http.mock.calls[0][0])).searchParams.get("q_organization_domains_list[]"))
    .toBe("lake.example");
});

test.each([["valid", "Valid"], ["invalid", "Invalid"], ["accept_all", "Accept-all"], ["unknown", "Unknown"]])(
  "Hunter verification keeps %s distinct", async (status, outcome) => {
    const email = "jobs@lake.example";
    http.mockResolvedValueOnce(Response.json({ data: { email, status, score: 72 } }));
    const result = await lookup({ ...query, action: "verify", email }, reserve);
    expect(result.verification).toMatchObject({ outcome, confidence: 72 });
  },
);

test("throttling and invalid responses do not produce contact records", async () => {
  http.mockResolvedValueOnce(new Response("", { status: 429, headers: { "Retry-After": "180" } }));
  await expect(lookup(query, reserve)).rejects.toBeInstanceOf(Throttled);
  http.mockResolvedValueOnce(Response.json({ data: { emails: "malformed" } }));
  await expect(lookup(query, reserve)).rejects.toThrow();
});

test("a Hunter processing restriction produces a suppression signal", async () => {
  http.mockResolvedValueOnce(new Response("", { status: 451 }));
  const result = await lookup({ ...query, action: "verify", email: "hr@lake.example" }, reserve);
  expect(result.verification?.outcome).toBe("Restricted");
});
