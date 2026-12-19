# Local REST contract

Base `http://127.0.0.1:4100/api`. Use JSON including `{}` for DELETE. Success returns 200 and a document, list or operation result. Keys are 64 lowercase hexadecimal characters except source tokens and the singleton profile. The application uses a snapshot instead of separate collection reads. No bearer tokens or credential-based providers are used.

| Method and path | Payload and result |
|---|---|
| GET /health | `{"ready":true}` or 503 |
| GET /dashboard | profile, jobs with score and application, companies, contacts, apps, drafts, messages, tasks, last 40 runs, sources, searches and follow-up keys |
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
| POST /searches | intent, candidate, role, location, exclude, days from 1 to 365 |
| POST /sources | `{"key":"greenhouse","hours":0,"priority":1}`. Hours 0–720 and priority 0–10 |
| POST /scan | `{"key":"fixture"}` enqueues a configured source |
| PATCH /runs/:key | `{}` cancels pending, retrying or running work |

## Exercise the parser without saving data

```sh
curl -sS http://127.0.0.1:4100/api/analyze \
  -H 'Content-Type: application/json' \
  -d '{"body":"Complete the assessment within 72 hours","zone":"Asia/Kolkata","received":"2026-12-17T13:20:00+05:30"}'
```

Expected due value is `2026-12-20T07:50:00.000Z`. Confirm using the same input plus title and due. Changing the application stage is a separate command.

## Failure handling

Validation errors return 400 with an error string including field paths. Examples include invalid URLs, dates, missing fields, unrecognized enums, invalid keys and backwards stage movement without a reason. Look up exact enum strings in shared/domain.ts. Batch size is 1–100 and the server limits JSON to 1 MB. Check for 403 on disallowed origins, 404 for absent keys, 409 for conflicting writes, 413 for oversized requests, 415 for missing JSON and 429 for request throttling. Unexpected server errors return a generic 500. An unreachable database during boot exits the process. Upstream errors appear on workflow records after enqueue succeeds.
