# Local REST contract

## Reviewed Gmail workflows

Use JSON for POST operations. All paths are under /api. The browser supplies an HttpOnly session cookie.

| Route | Behavior |
|---|---|
| GET /gmail/status | Configuration, connected account, expiration and draft capability |
| POST /gmail/connect | Boolean compose chooses requested access. Returns Google authorization URL |
| GET /gmail/callback | Checks one-time state, exchanges code with PKCE and redirects to Inbox |
| POST /gmail/disconnect | Ends the local connection |
| POST /gmail/recent | Lists up to five recruitment message headers |
| POST /gmail/preview | Accepts a listed id. Returns selected text and hashed message and thread IDs |
| POST /analyze and /messages | Preview fields and zone. Gmail persistence requires confirmed true and a matching session preview. Application suggestions require a separate manual update |
| POST /gmail/drafts/:key | Requires confirmed true, approved updatedAt, email and account. Reserves the export before creating an unsent draft |

## Stage 3 · Company research

- POST `/api/companies/:key/research` with `authorized: true`, provider Hunter or Apollo and action search. An optional region filters disclosed locations. Hunter also accepts domain using the saved company name, or verify with a contact key in contact. Verification stores the outcome on that contact.
- POST `/api/companies/:key/contact` with the selected preview token, `confirmed: true` and a relevance reason. The server checks company and domain, then inserts only if the contact is new.
- Dashboard contactProviders reports configuration issues. Budgets show remaining requests and cooldowns. Expect 400 for invalid consent or address, 409 for disconnected providers or stale previews, 429 for limits and 502 for unavailable or malformed upstream responses.

## Resume analysis

All routes below use the local /api prefix. Responses request no caching.

| Method and path | Input and result |
|---|---|
| POST /resumes/parse | Raw application/pdf up to 2 MiB, returns text preview without persistence |
| POST /resumes | JSON name, content (1–40,000 characters), optional projects array of up to 12 GitHub url and evidence pairs, reviewed true. Returns stable key |
| GET /resumes | Version metadata and AI configuration flag |
| POST /resumes/:key/read | Empty object returns the selected version |
| DELETE /resumes/:key | Empty object removes only that snapshot |
| POST /resumes/:key/fit | Job key in job and optional boolean useAI. Returns profile rules, similarity, gaps, project matches, recommendations and employer preparation notes |

## Workspace endpoints

Base `http://127.0.0.1:4100/api`. Use JSON including `{}` for DELETE. Success returns 200 and a document, list or operation result. Keys are 64 lowercase hexadecimal characters except source tokens and the singleton profile. The application uses a snapshot instead of separate collection reads. The local API has no login. Optional provider credentials remain server-side.

| Method and path | Payload and result |
|---|---|
| GET /health | `{"ready":true}` or 503 |
| GET /dashboard | profile, jobs with score and application, companies, contacts, apps, drafts, messages, tasks, last 40 runs, sources, searches, follow-up keys, budgets, searchBlock and up to 50 pending suggestions |
| POST /profile | Full replacement with name and optional string fields from shared/domain.ts. Include timezone, e.g. Asia/Kolkata |
| POST /extract | `{"body":"Company: Demo\nHiring Analyst"}` → kind and editable rows. No writes |
| POST /jobs | `{"rows":[{"company":"Demo","title":"Analyst","skills":"SQL","cutoff":"8.5"}]}` → array of key, duplicate and possible flags |
| PATCH /jobs/:key | favorite boolean, override reason, mergedInto key or empty string, or full facts document |
| POST /companies | name plus domain, careers, product, evidence, watch, notes and details |
| POST /contacts | companyId, name, email or empty string, source, status, optional reason and details |
| POST /applications | opportunity key in key, stage, optional outreach, evidence URL, notes, positive, details and correction reason |
| POST /drafts | job key, contact key or empty string, intent such as Direct application. Returns existing key and duplicate flag on repeat |
| PATCH /drafts/:key | subject, body, status, optional contact and resume reference. Sent is manual |
| POST /analyze | body, subject, sender, received with offset and zone. Returns proposal and possible job key |
| POST /messages | Same mail plus task fields below or eventOnly true. The job must be tracked if supplied |
| POST /tasks | title, due timestamp, optional job, priority, notes, dependencies, checklist, done. Include key to update |
| DELETE /tasks/:key, /contacts/:key, /messages/:key, /drafts/:key | Deletes only that record |
| POST /searches | intent, candidate, role, location, exclude, days from 1 to 365, enabled boolean (default false) and hours 0–720 (default 0). Resubmit the same criteria to update its schedule |
| POST /searches/:key/run | Empty JSON object. Enqueues an enabled, authorized query. Returns 409 for disabled or unavailable access |
| POST /suggestions/:key/dismiss | Empty JSON object. Removes the link from pending review |
| POST /sources | `{"key":"greenhouse","hours":0,"priority":1}`. Greenhouse token, lever:token, ashby:token or simulation. Hours 0–720 and priority 0–10 |
| POST /scan | `{"key":"fixture"}` enqueues a configured source |
| PATCH /runs/:key | `{}` cancels pending, retrying or running work |

## Discovery review

Use POST /extract for a preview. To import a pending suggestion, include its key as `suggestion` and `confirmed: true` alongside rows in POST /jobs. Each row must retain the pending URL, Hiring post source and postId. Missing confirmation returns 409. Mismatched provenance returns 400. Regular manual imports retain their existing contract.

Budgets expose provider, limit, remaining and optional cooldown. Scheduled and manual runs share reservations. A search run uses `search:<key>` as its source. The Publishing state closes the cancellation window. A partial run reports rejected rows without advancing last success.

## Exercise the parser without saving data

```sh
curl -sS http://127.0.0.1:4100/api/analyze \
  -H 'Content-Type: application/json' \
  -d '{"body":"Complete the assessment within 72 hours","zone":"Asia/Kolkata","received":"2026-12-17T13:20:00+05:30"}'
```

Expected due value is `2026-12-20T07:50:00.000Z`. Confirm using the same input plus title and due. Changing the application stage is a separate command.

## Failure handling

Validation errors return 400 with an error string including field paths. Examples include invalid URLs, dates, missing fields, unrecognized enums, invalid keys and backwards stage movement without a reason. Look up exact enum strings in shared/domain.ts. Batch size is 1–100 and the server limits JSON to 1 MB. Check for 403 on disallowed origins, 404 for absent keys, 409 for conflicting writes, 413 for oversized requests, 415 for missing JSON and 429 for request throttling. Unexpected server errors return a generic 500. An unreachable database during boot exits the process. Upstream errors appear on workflow records after enqueue succeeds.
