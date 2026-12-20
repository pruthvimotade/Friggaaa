import { createHash, randomBytes } from "node:crypto";
import { load } from "cheerio";
import { z } from "zod";
import { Problem } from "./jobs";
import { hash } from "./parse";
import { blocked } from "../shared/domain";

const root = "https://gmail.googleapis.com/gmail/v1/users/me/";
const readScope = "https://www.googleapis.com/auth/gmail.readonly";
const composeScope = "https://www.googleapis.com/auth/gmail.compose";
const calendarScope = "https://www.googleapis.com/auth/calendar.events.owned";
const random = () => randomBytes(32).toString("base64url");
export const redirect = () => process.env.GOOGLE_REDIRECT_URI || "";
export const configured = () => Boolean(process.env.GOOGLE_CLIENT_ID?.trim() &&
  process.env.GOOGLE_CLIENT_SECRET?.trim() &&
  /^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}\/api\/gmail\/callback$/.test(redirect()));
const pending = new Map<string, { state: string; verifier: string; until: number; compose: boolean; calendar: boolean }>();
type Session = {
  token: string; email: string; compose: boolean; calendar: boolean; until: number;
  choices: Set<string>; reviews: Map<string, string>;
};
const sessions = new Map<string, Session>();
export function disconnect(sid: string) {
  pending.delete(sid);
  sessions.delete(sid);
}
export function begin(compose: boolean, calendar = false) {
  if (!configured()) throw new Problem("Google OAuth is not configured", 409);
  const sid = random(), state = random(), verifier = random();
  pending.set(sid, { state, verifier, until: Date.now() + 300000, compose, calendar });
  setTimeout(() => pending.delete(sid), 300000).unref();
  const query = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirect(),
    response_type: "code", access_type: "online", state, prompt: "select_account",
    scope: [readScope, compose && composeScope, calendar && calendarScope].filter(Boolean).join(" "),
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  });
  return { sid, url: "https://accounts.google.com/o/oauth2/v2/auth?" + query };
}

async function google(url: string, init: RequestInit) {
  try {
    const response = await fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(12000) });
    if (response.status === 401) throw new Problem("Reconnect Gmail", 401);
    if (!response.ok || !response.body) throw Error();
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of response.body as any) {
      size += chunk.length;
      if (size > 4_000_000) throw Error();
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString()) as Record<string, any>;
  } catch (e) {
    if (e instanceof Problem) throw e;
    throw new Problem("Google request failed. Check permissions or use manual entry.", 502);
  }
}

export async function exchange(sid: string, state: string, code: string) {
  const attempt = pending.get(sid);
  if (!configured() || !attempt || attempt.until <= Date.now() || attempt.state !== state || !code)
    throw new Problem("Expired or invalid OAuth request", 403);
  pending.delete(sid);
  const grant = await google("https://oauth2.googleapis.com/token", {
    method: "POST", body: new URLSearchParams({
      code, redirect_uri: redirect(), grant_type: "authorization_code",
      code_verifier: attempt.verifier, client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  });
  const scopes = String(grant.scope).split(" ");
  if (!scopes.includes(readScope) || typeof grant.access_token !== "string" ||
      !Number.isInteger(grant.expires_in) || grant.expires_in < 60)
    throw new Problem("Gmail read permission required", 403);
  const token = grant.access_token;
  const profile = await google(root + "profile", { headers: { Authorization: "Bearer " + token } });
  const email = z.email().parse(profile.emailAddress);
  const ttl = Math.min(grant.expires_in - 30, 3600) * 1000;
  const sessionId = random();
  sessions.set(sessionId, {
    token, email, compose: attempt.compose && scopes.includes(composeScope),
    calendar: attempt.calendar && scopes.includes(calendarScope),
    until: Date.now() + ttl, choices: new Set(), reviews: new Map(),
  });
  setTimeout(() => disconnect(sessionId), ttl).unref();
  return sessionId;
}
function session(sid: string) {
  const s = sessions.get(sid);
  if (!s || s.until <= Date.now() || !configured()) throw new Problem("Connect Gmail first", 409);
  return s;
}
export function status(sid: string) {
  const s = sessions.get(sid);
  return configured() && s && s.until > Date.now()
    ? { configured: true, email: s.email, compose: s.compose, calendar: s.calendar, until: s.until }
    : { configured: configured(), compose: false };
}
async function call(sid: string, path: string, body?: object) {
  try {
    return await google(root + path, {
      method: body ? "POST" : "GET",
      headers: { Authorization: "Bearer " + session(sid).token, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    if (e instanceof Problem && e.status === 401) disconnect(sid);
    throw e;
  }
}

const messageId = z.string().regex(/^[a-zA-Z0-9_-]{1,150}$/);
function headers(payload: any) {
  const values = z.array(z.object({ name: z.string(), value: z.string() })).parse(payload.headers);
  const get = (name: string) => values.find(h => h.name.toLowerCase() === name)?.value.slice(0, 500).trim() || "";
  return { subject: get("subject"), sender: get("from") };
}

export async function recent(sid: string) {
  const s = session(sid);
  const params = new URLSearchParams({
    maxResults: "5", q: "in:inbox newer_than:30d {interview assessment application recruiter hiring offer}",
  });
  const list = await call(sid, "messages?" + params);
  const records = z.array(z.object({ id: messageId })).max(5).parse(list.messages ?? []);
  const items = await Promise.all(records.map(async ({ id }) => {
    const row = await call(sid, "messages/" + id + "?format=metadata&metadataHeaders=From&metadataHeaders=Subject");
    return { id, ...headers(row.payload) };
  }));
  s.choices = new Set(items.map(i => i.id));
  return items;
}

function partText(part: any, depth = 0): string {
  if (!part || depth > 8 || part.filename || part.body?.attachmentId) return "";
  if (Array.isArray(part.parts)) {
    const parts = [...part.parts].sort((a, b) => Number(b.mimeType === "text/plain") - Number(a.mimeType === "text/plain"));
    for (const child of parts) {
      const text = partText(child, depth + 1);
      if (text) return text;
    }
  }
  if (!["text/plain", "text/html"].includes(part.mimeType) || typeof part.body?.data !== "string") return "";
  const text = Buffer.from(part.body.data, "base64url").toString("utf8");
  if (part.mimeType === "text/plain") return text.trim();
  const $ = load(text);
  $("script,style,noscript").remove();
  $("br,p,div").append("\n");
  return $("body").text().trim();
}

export function decodeMessage(row: any) {
  const body = partText(row.payload);
  const date = new Date(Number(row.internalDate));
  if (!body || body.length > 16000 || !Number.isFinite(+date))
    throw new Problem("Unsupported message. Paste a short authorized excerpt.");
  return { ...headers(row.payload), body, received: date.toISOString() };
}
export async function preview(sid: string, id: string) {
  const s = session(sid);
  if (!s.choices.has(id)) throw new Problem("Select a listed message", 409);
  const row = await call(sid, "messages/" + id + "?format=full");
  if (row.id !== id) throw new Problem("Message mismatch", 409);
  const mail = decodeMessage(row);
  const gmailId = hash(s.email, id), thread = hash(s.email, messageId.parse(row.threadId));
  if (s.reviews.size >= 20) s.reviews.clear();
  s.reviews.set(gmailId, hash(mail.sender, mail.subject, mail.body, mail.received, thread));
  return { ...mail, gmailId, thread };
}
export function checkReview(sid: string, m: {
  gmailId?: string; thread?: string; sender: string; subject: string; body: string; received: string;
}) {
  if (!m.gmailId && !m.thread) return;
  if (!m.gmailId || !m.thread ||
      session(sid).reviews.get(m.gmailId) !== hash(m.sender, m.subject, m.body, m.received, m.thread))
    throw new Problem("Select the message again", 409);
}

export function suggestion(category: string, subject: string, knownSender: boolean) {
  const byCategory: Record<string, string> = {
    Assessment: "Assessment", Interview: "Interview", Rejection: "Rejected", Offer: "Offer",
  };
  const stage = byCategory[category];
  const outreach = category === "Bounce" ? "Bounced" :
    knownSender && /^re\s*:/i.test(subject.trim()) ? "Replied" : "";
  return { stage: stage || "", outreach };
}

export function encodeDraft(d: { subject: string; body: string; status: string },
  c: { email: string; status: string }, outreach: string) {
  if (d.status !== "Approved" || blocked(c.status) || !z.email().safeParse(c.email).success ||
      ["Replied", "Bounced", "Suppressed"].includes(outreach) || /[\r\n]/.test(d.subject))
    throw new Problem("An approved draft and active recipient are required", 409);
  const subject = Array.from(d.subject.matchAll(/.{1,12}/gu), m =>
    "=?UTF-8?B?" + Buffer.from(m[0]).toString("base64") + "?=").join("\r\n ");
  const body = Buffer.from(d.body).toString("base64").match(/.{1,76}/g)?.join("\r\n");
  return Buffer.from([
    "To: " + c.email, "Subject: " + subject, "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", body,
  ].join("\r\n")).toString("base64url");
}
export async function createDraft(sid: string, raw: string) {
  if (!session(sid).compose) throw new Problem("Connect with draft permission", 409);
  const result = await call(sid, "drafts", { message: { raw } });
  return z.string().min(1).parse(result.id);
}

export async function calendarEvent(sid: string, account: string,
  task: { key: string; title: string; due: Date }, hours: number) {
  const s = session(sid);
  if (!s.calendar || account !== s.email) throw new Problem("Connect with Calendar permission", 409);
  const result = await google("https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=none", {
    method: "POST", headers: { Authorization: "Bearer " + s.token, "Content-Type": "application/json" },
    body: JSON.stringify({
      id: hash("deadline", task.key), summary: task.title,
      start: { dateTime: task.due.toISOString() },
      end: { dateTime: new Date(+task.due + 900000).toISOString() },
      reminders: { useDefault: false, overrides: [{ method: "popup", minutes: Math.min(40320, Math.round(hours * 60)) }] },
    }),
  });
  return { event: z.string().parse(result.id) };
}
