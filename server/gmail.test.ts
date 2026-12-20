import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  begin, exchange, status, recent, preview, disconnect, checkReview, decodeMessage,
  encodeDraft, createDraft, suggestion,
} from "./gmail";
import { analyze } from "./parse";

const http = vi.fn<typeof fetch>();
const scopes = "https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.compose";
const encode = (s: string) => Buffer.from(s).toString("base64url");
const message = {
  id: "a1", threadId: "b2", internalDate: String(Date.parse("2026-12-17T07:50:00Z")),
  payload: {
    headers: [{ name: "From", value: "hr@example.org" }, { name: "Subject", value: "Re: Engineer" }],
    parts: [
      { filename: "skip.txt", mimeType: "text/plain", body: { data: encode("private") } },
      { parts: [{ mimeType: "text/plain", body: { data: encode("Complete assessment within 72 hours") } }] },
    ],
  },
};
beforeEach(() => {
  vi.stubEnv("GOOGLE_CLIENT_ID", "fixture");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "private-secret");
  vi.stubEnv("GOOGLE_REDIRECT_URI", "http://127.0.0.1:4100/api/gmail/callback");
  http.mockReset().mockRejectedValue(Error("Unexpected external request"));
  vi.stubGlobal("fetch", http);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
async function connect(compose = false) {
  const flow = begin(compose);
  const params = new URL(flow.url).searchParams;
  const state = params.get("state")!;
  expect(params.get("code_challenge_method")).toBe("S256");
  expect(flow.url).not.toContain("private-secret");
  http.mockResolvedValueOnce(Response.json({ scope: scopes, expires_in: 3600, access_token: "secret-token" }))
    .mockResolvedValueOnce(Response.json({ emailAddress: "me@example.org" }));
  const sid = await exchange(flow.sid, state, "code");
  await expect(exchange(flow.sid, state, "code")).rejects.toThrow(/invalid OAuth/);
  expect(JSON.stringify(status(sid))).not.toContain("secret-token");
  return sid;
}

test("missing configuration and cross-browser OAuth state fail before HTTP", async () => {
  const flow = begin(false);
  await expect(exchange(flow.sid, "wrong", "code")).rejects.toThrow(/invalid OAuth/);
  await expect(exchange("another", new URL(flow.url).searchParams.get("state")!, "code"))
    .rejects.toThrow(/invalid OAuth/);
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
  expect(() => begin(true)).toThrow(/not configured/);
  expect(http).not.toHaveBeenCalled();
});

test("only a selected message is read and reviewed content cannot be replaced", async () => {
  const sid = await connect();
  await expect(preview(sid, "a1")).rejects.toThrow(/Select/);
  http.mockResolvedValueOnce(Response.json({ messages: [{ id: "a1" }] }))
    .mockResolvedValueOnce(Response.json(message)).mockResolvedValueOnce(Response.json(message));
  expect(await recent(sid)).toEqual([{ id: "a1", sender: "hr@example.org", subject: "Re: Engineer" }]);
  const mail = await preview(sid, "a1");
  expect(mail.body).not.toContain("private");
  expect(mail.thread).not.toBe(message.threadId);
  expect(analyze(mail.body, mail.received, "Asia/Kolkata").due).toBe("2026-12-20T07:50:00.000Z");
  checkReview(sid, mail);
  expect(() => checkReview(sid, { ...mail, body: "other" })).toThrow();
  disconnect(sid);
  expect(() => checkReview(sid, mail)).toThrow();
});

test("HTML interview extraction ignores scripts and never visits embedded links", () => {
  const mail = decodeMessage({ ...message, payload: {
    headers: [], mimeType: "text/html",
    body: { data: encode("<script>Offer letter</script><p>Interview 30 minutes https://example.org</p>") },
  } });
  expect(analyze(mail.body, mail.received, "Asia/Kolkata"))
    .toMatchObject({ category: "Interview", duration: "30 minutes", link: "https://example.org" });
  expect(http).not.toHaveBeenCalled();
});

test("reply suggestions require a known employer and do not imply a stage", () => {
  expect(suggestion("Update", "Re: Role", true)).toEqual({ stage: "", outreach: "Replied" });
  expect(suggestion("Interview", "Re: Role", false)).toEqual({ stage: "Interview", outreach: "" });
  expect(suggestion("Bounce", "Delivery failure", false).outreach).toBe("Bounced");
});

test("revoked access clears the session and provider errors stay private", async () => {
  const sid = await connect();
  http.mockResolvedValueOnce(new Response("secret body", { status: 401 }));
  await expect(recent(sid)).rejects.toThrow("Reconnect Gmail");
  expect(status(sid).email).toBeUndefined();
});

const draft = { subject: "Internship · Pune", body: "Profile and role", status: "Approved" };
const contact = { email: "hr@example.org", status: "Published in source" };
test("approval, recipient, header and reply checks run before export", () => {
  expect(() => encodeDraft({ ...draft, status: "Drafted" }, contact, "")).toThrow();
  expect(() => encodeDraft({ ...draft, subject: "Hi\r\nBcc: other@example.org" }, contact, "")).toThrow();
  expect(() => encodeDraft(draft, { ...contact, status: "Bounced" }, "")).toThrow();
  expect(() => encodeDraft(draft, contact, "Replied")).toThrow();
  expect(http).not.toHaveBeenCalled();
});

test("read-only choice prevents export even when Google returns broader scopes", async () => {
  const sid = await connect();
  await expect(createDraft(sid, "test")).rejects.toThrow(/draft permission/);
  expect(http).toHaveBeenCalledTimes(2);
  disconnect(sid);
});

test("compose creates an unsent MIME draft only", async () => {
  const sid = await connect(true);
  const raw = encodeDraft(draft, contact, "");
  expect(Buffer.from(raw, "base64url").toString()).toContain("To: hr@example.org\r\nSubject: =?UTF-8?");
  http.mockResolvedValueOnce(Response.json({ id: "draft-1" }));
  expect(await createDraft(sid, raw)).toBe("draft-1");
  expect(http.mock.calls.at(-1)?.[0]).toBe("https://gmail.googleapis.com/gmail/v1/users/me/drafts");
  expect(http.mock.calls.some(([url]) => String(url).includes("/send"))).toBe(false);
  disconnect(sid);
});
