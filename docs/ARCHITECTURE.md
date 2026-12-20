# How a vacancy moves through the system

```mermaid
flowchart LR
  A[Authorized text or CSV] --> B[React review]
  B --> C[Express and Zod]
  S[Schedule or manual scan] --> W[Mongo lease worker]
  W --> G[Permitted boards or local fixture]
  W --> P[Optional index links]
  P --> B
  G --> I[Identity and provenance]
  C --> I
  I --> M[(MongoDB)]
  C --> M
  M --> D[Dashboard and matching]
  D --> B
```

## Boundaries

`client/main.tsx` owns navigation, theme, modal selection and one Query cache. The cache refreshes after mutation and every ten seconds. Forms submit JSON through `client/ui.tsx`. Browser pagination shows 25 opportunities per page. Company and application associations use string keys. Client views do not depend on Mongo ObjectIds.

`server/index.ts` connects and initializes indexes before listening on loopback. Express applies Helmet, JSON size limits, local host and origin checks, CORS and a rate limit. Zod validates command payloads. Imported text stays text. The worker builds requests from fixed provider hosts, validated board identifiers and opt-in search criteria. Manual source URLs are evidence and cannot initiate server retrieval.

## Storage

`server/db.ts` defines the workspace models. Each has a unique key and timestamps.

| Model | Link and purpose |
|---|---|
| Profile | Singleton local candidate and preferences |
| Company | Normalized employer name, notes and evidence |
| Opportunity | Company key, facts, source reference array, optional merge target |
| Post | Shared post fingerprint and confirmation metadata |
| Search | Manual links and opt-in index schedules |
| Usage | Atomic daily request reservations and cooldown |
| Suggestion | Pending, dismissed or confirmed index link |
| Contact | Employer plus professional address or name |
| Application | Same key as vacancy, stage and embedded dated events |
| Draft | Opportunity, recipient and intent with previous versions |
| GmailExport | Duplicate protection and external draft reference |
| Inbox | Fingerprint of sender, subject, body and UTC received time |
| Task | Message key for imported tasks or independent key for manual tasks |
| Source | Board token, cadence, priority and last result |
| Workflow | Scan identity, retry time, lease and outcome |

## Identity and changes

Validated rows enter `server/jobs.ts`. Company plus external source ID and requisition are preferred. A conflicting requisition prevents a merge. Independent Greenhouse posting IDs remain separate even when one employer repeats a requisition. A shared requisition requires matching role and location across sources. The importer also checks role-aware cleaned URLs, post fingerprint or exact normalized payload. Tracking parameters and fragments are removed. Similar title and location signal possible duplication, never proof.

A deterministic key and Mongo unique index protect repeat upserts. References use $addToSet. Matching imports refresh non-empty facts and flag selected requirement changes. Manual merging hides the secondary record and shows its references with the primary. Unmerge restores visibility. Records with existing applications cannot be hidden this way. Cross-source reconciliation is a read followed by a write, so concurrent sources with different identities can still need review.

## Eligibility and scoring

`shared/domain.ts` checks batch, degree, minimum CGPA on a ten-point scale and years. Stated availability and relocation conditions use conservative text checks. An explicit failure dominates unknowns. Missing core evidence gives Needs review. A reasoned override is a note and preserves the computed verdict.

Score = round(100 × earned points / available weights). Skills use alias-normalized required overlap (35). Role and type use preference matches (20). Location and mode average known matches (15). Experience fit contributes 10. Publication freshness falls linearly over 30 days (10). Known INR compensation uses the low end against the corresponding monthly or annual floor (10). Coverage is the sum of available weights. Discovery never substitutes for publication. Scores are computed on reads so profile edits need no queue or cache invalidation beyond refreshing the snapshot.

## Reliability

The scheduler checks enabled sources every three seconds. A source and scheduled instant identify one run. Manual runs use a fresh UUID. A conditional findOneAndUpdate claims due or expired work, renewing the 60-second lease per listing. Attempt checks fence off superseded run updates. Fetch uses a 12-second timeout, no redirects and a 12 MB ceiling. Transient failures get up to three attempts with two and four minute waits. Permanent failure pauses scheduling. Re-save a cadence to enable it again. Cancellation is cooperative between rows. A failed scan never closes listings. Small text extractions run synchronously.

The worker checks ownership before each request and row, then conditionally enters Publishing before processing absences. The next successful complete snapshot advances the checkpoint. Partial scans do not count misses. Two misses on every observed board hide a job from Active until a new sighting. Pending search links never flow directly into ingestion. See [provider limits](INTEGRATIONS.md) and [storage semantics](DATABASE.md).

## Messages and tasks

`server/parse.ts` proposes a category, excerpt, link and date. Relative hours start at the received instant. Business days skip weekends only. Ambiguous expressions stay blank for confirmation. The server recomputes evidence during confirmation and stores the chosen instant separately. An event can be saved without a task. Task upsert by message identity allows replays to repair an interrupted insert. Multi-document writes are not transactions. Deleting a message retains its task. Drafts and application stages are independent. Marking a draft sent records a manual action. Follow-up suggestions conservatively suppress companies with blocked contacts.
