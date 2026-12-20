# OpportunityOS implementation status

## Current stage delivery · 20 December 2026

The approved Stage 1–7 work item is marked done. Source review and current verification show that the work is not uniformly complete: Stage 6 remains local-only and does not provide authenticated, owner-scoped accounts or a safe shared-hosting boundary.

| Stage | Current implementation |
|---|---|
| 1 · Discovery | Permitted Greenhouse, Lever and Ashby adapters, simulations, opt-in schedules, manual search, source evidence and reviewed imports. Live-provider behavior remains unverified. |
| 2 · Resume intelligence | Reviewed resume snapshots, common text-based PDF extraction, candidate-provided evidence and optional local semantic matching. Scanned/encrypted PDFs and OCR are unsupported. |
| 3 · Company and contact intelligence | Reviewed company/contact enrichment, optional provider queries, limits, deduplication and address verification. Live-provider behavior remains unverified. |
| 4 · Gmail workflows | Optional OAuth and selected-message review, draft export and suggested transitions. No automatic sending or stage changes; live Google behavior remains unverified. |
| 5 · Calendar and productivity | Timezone-aware agenda, configurable in-app reminders and ranked daily priorities. Individual approved deadlines can now be downloaded as `.ics` events, with the configured reminder threshold. |
| 6 · Account isolation and deployment | Partial: database namespace validation, loopback binding, local-host/origin checks, security headers and API rate limiting protect the local single-candidate app. Authentication, owner-scoped data and shared-hosting isolation are absent; do not expose it to a network. |
| 7 · Planning and analytics | Analytics and reviewable application/follow-up assistance are present. Suggestions remain candidate-controlled and do not send messages or change application stages. |

See [SETUP_CHECK.md](../SETUP_CHECK.md) for the current working-tree verification. This status is distinct from the original audit snapshot and does not imply that every SRS item is complete.

## Stage 4 · FR-07 through FR-11

Inbox supports optional Google consent, on-demand recruitment headers, selected-message extraction, known-sender reply detection and reviewed event or task creation. Thread, employer and requisition clues suggest an application. An ambiguous association requires selection. Stage and outreach suggestions are separate candidate actions. Follow-up dates use the task editor. Approved saved drafts can be copied to Gmail after a second confirmation. No sending, unattended sync, attachment export or automatic stage changes. Live Google behavior remains unverified.

## Stage 3 · FR-05 and FR-06

The Companies and Contacts editors now support domain suggestions, optional Hunter and Apollo recruiting searches, manual review, deduplication, evidence, request limits and Hunter work-address verification. The designated application address is prioritized in the recipient list. Invalid and restricted verification outcomes are suppressed. Search coverage depends on provider fields and authorization. No automatic enrichment, inferred emails, profile crawling or sending. Live access remains unverified.

## Stage 2 · Resume intelligence

FR-01 and FR-14 now include reviewed resume versions and candidate-provided GitHub evidence in Profile. FR-04 retains the existing hard rules and weighted score alongside separate offline or optional local semantic comparison. FR-05 and FR-12 use stored company evidence and application counts for preparation, with resume-specific gaps and questions. Current full-suite results are recorded in [TESTING.md](TESTING.md).

The PDF parser handles common literal and hexadecimal text in uncompressed or Flate streams. Check extraction order and characters before saving. Custom font maps, encryption, image scans and OCR are unsupported. Paste corrected text when needed. The tool does not verify achievements, perform external company research or attach resumes to outgoing messages.

## Historical Stage 1 discovery audit · 20 December 2026

This section records the Stage 1 implementation snapshot. Its verification counts and the initial discovery matrix below are historical; later stages and the current verification are summarized above and in [TESTING.md](TESTING.md).

| SRS | Current implementation | Evidence and gaps |
|---|---|---|
| §2, FR-02, T07, T23 | server/providers.ts collect supports Greenhouse, Lever, Ashby and simulations. searchPosts filters a single permitted result page. | Stub contracts pass. Live access, coverage and retention rights require separate verification. |
| FR-02, FR-14 | server/app.ts searches and client/discover.tsx Discover provide opt-in schedules, manual links, authorization status and pending-link review. | Disabled by default. No direct social retrieval. Mongo and browser confirmation tests require local execution. |
| FR-03, T02, T03, T08 | server/jobs.ts identify distinguishes conflicting IDs, roles and locations. finishSnapshot requires two complete misses across every observed board. | Six new pure identity tests pass. Replay, expiry and active evidence on another board require Mongo. |
| FR-12, T24 | client/overview.tsx Feed and Detail expose expired records and per-board dates. SettingsPage shows usage and outcomes. | Browser checks pending. Index discovery never determines publication. |
| FR-13 | server/worker.ts tick checks attempts and lease expiry, fences publication, reserves per-page usage and checks permission again at execution. | Local Mongo tests pending. Multi-document writes and cancellation are cooperative. |
| Privacy and traceability | Suggested conversions require confirmation and matching provenance. Only canonical post links are saved by the index adapter. | Legacy direct imports remain available. Raw user-supplied post descriptions can persist. Review storage obligations before enabling indexing. |

## Original audit snapshot

Stage 0 · 20 December 2026 · [SRS v1.1](../OpportunityOS_SRS.md) · working tree at 525686b plus test isolation changes.

## Original audit P0 findings (re-evaluate against current implementation)

1. **Protect distinct openings and candidate decisions.** server/jobs.ts ingest can match shared requisitions across sources without checking title or location. Its key for a requisition without an external ID omits the role. Two roles with one requisition can collapse. A changed requisition can split a stable external ID. Require corroboration and a review path for conflicts. Test all three cases before expanding providers.
2. **Make freshness trustworthy.** server/worker.ts tick updates Source.last even after partial ingestion and writes source health without checking the final lease update succeeded. Current Job.lastSeen cannot explain which source was complete. Keep partial, cancelled and failed scans from expiring records or advancing success.
3. **Enforce review at persistence.** client/discover.tsx Review requires permission, but server/app.ts jobs accepts rows directly. server/jobs.ts ingest creates a contact from any provided email. Preserve explicit consent, verify the destination and separate unsupported pay from scored facts. Minimize retained post text.
4. **Complete core controls.** Add verified achievement and link evidence, better branch and joining checks, company-level history, inbox transition suggestions, recipient-specific suppression and privacy controls. Close dashboard gaps for pending drafts, time ranges and merge counts.
5. **Re-establish release evidence.** [Current baseline](TESTING.md) has seven passing units. Mongo setup blocked 25 integration cases and IPC blocked Chrome. Repeat both, then T18 in a clean checkout. Verify public demo redaction and the genuine activity register before submission. Historical live results cannot establish current provider availability.

The saved query opens a manual search. Automated social discovery is conditional on permitted access. Local import remains usable by design. No new connector, live request, external send or migration was made during this audit.

## Reading the evidence

The audit uses six labels. **Implemented** means the local code covers the stated behavior, **Partial** means a named gap remains, **Missing** means no implementation found in the reviewed path, **Simulated** means fixture only, **Conditional** means external authorization or credentials are required, **Unverified** means a runtime or delivery claim lacks current evidence. Conditional rows describe prerequisites, not working adapters. Priorities follow the enclosing SRS requirement. Core NFRs and acceptance cases are treated as P0 unless otherwise indicated.

Each location is a file and symbol or route. In the tables, T numbers refer to the acceptance register below. U means a fresh unit pass, I a blocked integration test, B the blocked browser journey, H historical evidence in TESTING.md, S static inspection only. Test references cover the named example only. No inferred passes.


## FR-01 · Profile

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-01.1 | P0 | Implemented | [shared/domain.ts](../shared/domain.ts) `profile` | B | Candidate identity, education, grade, projects, skills, experience, links and availability; edit via profile route |
| FR-01.2 | P0 | Partial | [shared/domain.ts](../shared/domain.ts) `profile` | S | Preferences include roles, types, locations, modes, floors and exclusions; single graduation year, no eligible-year list |
| FR-01.3 | P0 | Partial | [shared/domain.ts](../shared/domain.ts) `profile` | S | Achievement text lacks individual verification |
| FR-01.4 | P0 | Partial | [shared/domain.ts](../shared/domain.ts) `profile` | S | Resume URL and version only; no version inventory |
| FR-01.5 | P0 | Implemented | [server/app.ts](../server/app.ts) `dashboard` | T06 | Recalculate matches on dashboard read after profile update without collecting again |

## FR-02 · Discovery

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-02.1 | P0 | Partial | [client/discover.tsx](../client/discover.tsx) `Discover` | S | Intent, candidate, role, location, exclusions and days target posts; manual search only |
| FR-02.2 | P0 | Implemented | [server/app.ts](../server/app.ts) `searches` | S | Arbitrary role text saved, including software and graduate roles |
| FR-02.3 | P0 | Partial | [server/app.ts](../server/app.ts) `sources` | S | Board token, interval and priority; company domains do not drive collection |
| FR-02.4 | P0 | Implemented | [client/discover.tsx](../client/discover.tsx) `Review` | T19,T22 | Editable post URL, poster, application destination and contact with permission checkbox |
| FR-02.5 | P0 | Implemented | [client/discover.tsx](../client/discover.tsx) `CSV` | I | Column mapping and manual Import, duplicate CSV case |
| FR-02.6 | P0 | Partial | [client/discover.tsx](../client/discover.tsx) `SettingsPage` | T07 | Manual scan, next run and result counts; partial run can appear as last success |
| FR-02.7 | P0 | Partial | [shared/domain.ts](../shared/domain.ts) `job` | T24 | Normalized employment fields, publication and deadline; no distinct expiry field |
| FR-02.8 | P0 | Implemented | [client/overview.tsx](../client/overview.tsx) `Feed` | S | Text, location, minimum experience, discovery since, score and eligibility |
| FR-02.9 | P0 | Partial | [client/overview.tsx](../client/overview.tsx) `Detail` | T24 | Unknown publication, created and last seen visible; no per-source verification timestamp |
| FR-02.10 | P0 | Unverified | [server/worker.ts](../server/worker.ts) `collect` | H | Genuine Greenhouse adapter, earlier 19-job replay only |
| FR-02.11 | P0 | Simulated | [server/worker.ts](../server/worker.ts) `fixture` | T07 | Offline Cheerio example independent of live provider |

## FR-03 · Deduplication and freshness

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-03.1 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `ingest` | T02 | External ID scoped to company and source; conflicting requisitions break replay |
| FR-03.2 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `clean` | T20 | Tracking parameters and fragment removed; URL reconciliation also depends on role |
| FR-03.3 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `ingest` | T03 | Distinct same-board IDs preserved; cross-source shared requisition can overmerge |
| FR-03.4 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `ingest` | S | Similarity flags normalized role and location within employer; type omitted |
| FR-03.5 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `ingest` | T19 | Set of refs retained; manual merge points to target without combining evidence |
| FR-03.6 | P0 | Implemented | [server/app.ts](../server/app.ts) `jobs/:key` | S | Same-company guarded merge and clearable mergedInto; conflicting requisitions rejected |
| FR-03.7 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `ingest` | S | Only five changed fields highlighted; removed values can persist |
| FR-03.8 | P0 | Missing | [server/db.ts](../server/db.ts) `Job` | S | Archive flag does not distinguish removed, expired, unverified and stale |
| FR-03.9 | P0 | Implemented | [server/worker.ts](../server/worker.ts) `tick` | T07 | A collection failure does not close vacancies |

## FR-04 · Eligibility and ranking

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-04.1 | P0 | Partial | [server/parse.ts](../server/parse.ts) `extract` | T19 | Labeled fields and patterns; multi-role specifics require manual entry |
| FR-04.2 | P0 | Implemented | [shared/domain.ts](../shared/domain.ts) `match` | T04,T05 | Three eligibility outcomes; missing hard evidence yields review |
| FR-04.3 | P0 | Implemented | [shared/domain.ts](../shared/domain.ts) `match` | T04 | Batch, years and 10-point cutoff; 8.38 misses 8.5 by 0.12 |
| FR-04.4 | P0 | Partial | [shared/domain.ts](../shared/domain.ts) `match` | S | Degree text heuristics lack separate branch evaluation |
| FR-04.5 | P0 | Partial | [shared/domain.ts](../shared/domain.ts) `match` | S | Relocation and joining use simple comparisons, not date windows |
| FR-04.6 | P0 | Implemented | [shared/domain.ts](../shared/domain.ts) `match` | T05,T06 | Skills 35, role 20, location/mode 15, experience 10, freshness 10, compensation 10 |
| FR-04.7 | P0 | Implemented | [shared/domain.ts](../shared/domain.ts) `match` | T05 | Unknown components excluded from denominator with coverage |
| FR-04.8 | P0 | Partial | [client/overview.tsx](../client/overview.tsx) `Detail` | S | Matched and missing skills and rule results; no exact evidence span per rule |
| FR-04.9 | P0 | Partial | [server/app.ts](../server/app.ts) `jobs/:key` | S | Favorite and free-text override, UI prompts for reason, API permits blank overrides |

## FR-05 · Company intelligence

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-05.1 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `company` | T19 | Normalized name groups roles; domain not used for identity |
| FR-05.2 | P0 | Partial | [shared/domain.ts](../shared/domain.ts) `job` | S | Poster and employer fields lack typed agency relationships |
| FR-05.3 | P0 | Implemented | [client/records.tsx](../client/records.tsx) `Editor` | S | Company watch and notes |
| FR-05.4 | P0 | Partial | [server/app.ts](../server/app.ts) `companies` | S | Product, locations, URL, evidence and verified date; technology provenance unstructured |
| FR-05.5 | P0 | Partial | [client/records.tsx](../client/records.tsx) `Editor` | S | Jobs show application and outreach state; response timeline spread across records |
| FR-05.6 | P1 | Missing | [server/db.ts](../server/db.ts) `Company` | S | No evidence-grounded summary |
| FR-05.7 | P1 | Missing | [server/db.ts](../server/db.ts) `Company` | S | No dated company compensation research |

## FR-06 · Contacts

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-06.1 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `ingest` | T22 | Published email recorded; no ranked selection or stored permission record |
| FR-06.2 | P1 | Conditional | [client/discover.tsx](../client/discover.tsx) `SettingsPage` | S | Provider search disconnected; authorized company lookup required |
| FR-06.3 | P1 | Partial | [client/records.tsx](../client/records.tsx) `Editor` | S | Role and region fields stored without provider filtering |
| FR-06.4 | P0 | Partial | [server/app.ts](../server/app.ts) `contacts` | S | Company, name, email, status and source; rationale optional, verification date unclear |
| FR-06.5 | P0 | Partial | [client/records.tsx](../client/records.tsx) `Editor` | S | Professional-only guidance; email format alone cannot exclude personal addresses |
| FR-06.6 | P0 | Partial | [shared/domain.ts](../shared/domain.ts) `statuses` | T10 | Manual verification and suppression states; no likely tier |
| FR-06.7 | P0 | Implemented | [server/app.ts](../server/app.ts) `contacts` | I | Manual entry, edit and deletion; new address gets separate record |
| FR-06.8 | P0 | Partial | [client/discover.tsx](../client/discover.tsx) `SettingsPage` | S | Disconnected label and manual channel; no provider failure reason |
| FR-06.9 | P0 | Implemented | [server/app.ts](../server/app.ts) `drafts/:key` | T10 | Approval and manual Sent require active email; no delivery performed |

## FR-07 · Outreach

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-07.1 | P0 | Implemented | [client/records.tsx](../client/records.tsx) `Editor` | T09 | Job, contact, intent and editable resume reference |
| FR-07.2 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `generate` | T09 | Profile and role template lacks achievement verification checks |
| FR-07.3 | P0 | Implemented | [server/jobs.ts](../server/jobs.ts) `generate` | S | Deterministic local generation without AI |
| FR-07.4 | P0 | Implemented | [client/records.tsx](../client/records.tsx) `Editor` | T09 | Editable subject/body, copy, save, approval, rejection and history |
| FR-07.5 | P0 | Partial | [server/app.ts](../server/app.ts) `drafts` | T09,T10 | Local dedupe by job, contact and intent; no external idempotency |
| FR-07.6 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `generate` | S | Profile links included without evidence checks; no attachment verification |
| FR-07.7 | P1 | Conditional | [client/discover.tsx](../client/discover.tsx) `SettingsPage` | S | Gmail draft creation needs consent and connector |
| FR-07.8 | P1 | Conditional | [client/records.tsx](../client/records.tsx) `Editor` | S | Sent records local action only; provider send needs separate confirmation |

## FR-08 · Lifecycle

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-08.1 | P0 | Implemented | [shared/domain.ts](../shared/domain.ts) `stages` | T15 | Ten stages from discovery through closure |
| FR-08.2 | P0 | Implemented | [server/app.ts](../server/app.ts) `applications` | T15 | Separate outreach enum, dated corrections, notes and evidence per vacancy |
| FR-08.3 | P0 | Implemented | [server/app.ts](../server/app.ts) `applications` | T15 | Backward and terminal changes require reason |
| FR-08.4 | P0 | Partial | [server/app.ts](../server/app.ts) `analyze` | T16 | Email does not change stage; explicit suggested transition absent |

## FR-09 · Inbox

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-09.1 | P0 | Implemented | [client/schedule.tsx](../client/schedule.tsx) `Mailbox` | T11 | Paste message with received time and review |
| FR-09.2 | P1 | Conditional | [client/discover.tsx](../client/discover.tsx) `SettingsPage` | S | Selected-message Gmail sync needs OAuth and implementation |
| FR-09.3 | P0 | Partial | [server/parse.ts](../server/parse.ts) `analyze` | T11 | Nine categories by regex; question mark alone can classify unrelated mail |
| FR-09.4 | P0 | Partial | [server/app.ts](../server/app.ts) `analyze` | B | Company or requisition match, ambiguity left blank; no thread or role match |
| FR-09.5 | P0 | Partial | [server/parse.ts](../server/parse.ts) `analyze` | T12 | Link, duration, date phrase and excerpt; requested action and company unstructured |
| FR-09.6 | P0 | Implemented | [server/app.ts](../server/app.ts) `messages` | T14 | Reject unrelated category and save approved event with limited evidence |
| FR-09.7 | P0 | Partial | [server/app.ts](../server/app.ts) `messages` | T14 | Local content/time hash; no provider message or thread identity |
| FR-09.8 | P0 | Implemented | [server/app.ts](../server/app.ts) `analyze` | T16 | No command execution or automatic stage changes |
| FR-09.9 | P0 | Implemented | [client/schedule.tsx](../client/schedule.tsx) `Mailbox` | B | Assessment preview and editable checklist |

## FR-10 · Deadlines

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-10.1 | P0 | Implemented | [server/parse.ts](../server/parse.ts) `analyze` | T12 | Absolute IST/UTC, elapsed hours and business days |
| FR-10.2 | P0 | Implemented | [client/ui.tsx](../client/ui.tsx) `utc` | T12 | Candidate zone conversion, UTC storage and local display |
| FR-10.3 | P0 | Implemented | [server/app.ts](../server/app.ts) `messages` | T14 | Original phrase and received timestamp retained |
| FR-10.4 | P0 | Partial | [server/parse.ts](../server/parse.ts) `analyze` | T13 | Ambiguity and conflict flagged; unsupported phrases require manual resolution |
| FR-10.5 | P0 | Implemented | [client/schedule.tsx](../client/schedule.tsx) `TaskEditor` | B | Deadline, priority, source, completion, checklist, dependencies and notes |
| FR-10.6 | P0 | Implemented | [client/schedule.tsx](../client/schedule.tsx) `Agenda` | B | Calendar and task status views |
| FR-10.7 | P0 | Implemented | [client/main.tsx](../client/main.tsx) `App` | S | Configurable in-app reminder window |
| FR-10.8 | P1 | Implemented | [client/schedule.tsx](../client/schedule.tsx) `Tasks` | U,B | Confirmed task deadlines download as escaped, UTF-8-folded `.ics` events with the configured reminder threshold |
| FR-10.9 | P2 | Missing | [client/main.tsx](../client/main.tsx) `App` | S | No consented external reminder delivery |

## FR-11 · Follow-up

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-11.1 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `followable` | T10 | Configured cadence uses application updatedAt, edits can shift timing |
| FR-11.2 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `followable` | T10 | Suppression and duplicate checks can block all contacts for one company |
| FR-11.3 | P0 | Missing | [server/jobs.ts](../server/jobs.ts) `generate` | S | No prior-conversation context selection |
| FR-11.4 | P1 | Missing | [client/overview.tsx](../client/overview.tsx) `Home` | S | Manual draft suggestions only; no send queue, cooldown limits or delivery |

## FR-12 · Dashboard

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-12.1 | P0 | Partial | [client/overview.tsx](../client/overview.tsx) `Home` | T17 | Recommendations and open tasks; lacks dedicated new-today, pending draft and active-only counts |
| FR-12.2 | P0 | Implemented | [client/overview.tsx](../client/overview.tsx) `Pipeline` | B | Stage board and Home chronological activity |
| FR-12.3 | P0 | Partial | [client/overview.tsx](../client/overview.tsx) `JobRows` | T24 | Score and publication with linked details; lacks distinct freshness states |
| FR-12.4 | P0 | Partial | [client/overview.tsx](../client/overview.tsx) `Feed` | S | Status, source, location and since; no end-date range |
| FR-12.5 | P0 | Implemented | [client/overview.tsx](../client/overview.tsx) `Analytics` | S | Milestone funnel from active jobs and stage histories |
| FR-12.6 | P0 | Implemented | [client/overview.tsx](../client/overview.tsx) `Analytics` | S | Reply and positive counts with outreach denominator |
| FR-12.7 | P0 | Implemented | [client/overview.tsx](../client/overview.tsx) `Analytics` | S | Weekly application counts, mean dated reply latency and skill gaps |
| FR-12.8 | P0 | Partial | [client/overview.tsx](../client/overview.tsx) `Analytics` | S | Source totals only, no per-source yield |
| FR-12.9 | P0 | Partial | [client/discover.tsx](../client/discover.tsx) `SettingsPage` | T07 | Run, error, retry and row counts, no separate merge count |
| FR-12.10 | P0 | Implemented | [client/main.tsx](../client/main.tsx) `App` | B | Loading, error and retry; Empty in ui.tsx |
| FR-12.11 | P0 | Unverified | [server/app.ts](../server/app.ts) `dashboard` | T17 | Stored rows power counts; seeded totals not rechecked |

## FR-13 · Reliability

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-13.1 | P0 | Partial | [server/worker.ts](../server/worker.ts) `tick` | T07 | Mongo collection queue; extraction remains synchronous |
| FR-13.2 | P0 | Implemented | [server/worker.ts](../server/worker.ts) `enqueue` | T08 | Source and time slot dedupe with unique key |
| FR-13.3 | P0 | Partial | [server/worker.ts](../server/worker.ts) `tick` | T08 | Atomic claim and lease renewal; final source write not fenced |
| FR-13.4 | P0 | Implemented | [server/db.ts](../server/db.ts) `Run` | T07,T08 | States, attempts, timestamps, safe errors, duration and partial results |
| FR-13.5 | P0 | Implemented | [server/worker.ts](../server/worker.ts) `tick` | I | Retry unavailable or rate-limited responses up to three attempts; blocked and invalid responses stop |
| FR-13.6 | P0 | Partial | [server/worker.ts](../server/worker.ts) `tick` | S | Periodic boards, manual rerun and history; saved searches unscheduled |
| FR-13.7 | P0 | Partial | [server/app.ts](../server/app.ts) `runs/:key` | S | Cancellation changes state but does not abort fetch |
| FR-13.8 | P0 | Partial | [server/index.ts](../server/index.ts) `loop` | T07 | Generic error and persisted outcomes; limited structured event logging |
| FR-13.9 | P0 | Implemented | [client/discover.tsx](../client/discover.tsx) `SettingsPage` | T23 | Failure visible with remaining sources and manual fallback |

## FR-14 · Settings and future scope

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| FR-14.1 | P0 | Implemented | [client/discover.tsx](../client/discover.tsx) `SettingsPage` | S | Local integration status and job/task JSON exports |
| FR-14.2 | P0 | Implemented | [server/app.ts](../server/app.ts) `profile` | T06 | Editable profile preferences |
| FR-14.3 | P0 | Implemented | [server/reset.ts](../server/reset.ts) `connect` | S | Demo-only confirmed reset guard inspected, never run |
| FR-14.4 | P0 | Partial | [client/discover.tsx](../client/discover.tsx) `Review` | S | Local approval controls; no configurable retention/privacy settings |
| FR-14.5 | P1 | Partial | [shared/domain.ts](../shared/domain.ts) `profile` | S | Single resume version, no variant recommendations |
| FR-14.6 | P1 | Implemented | [client/schedule.tsx](../client/schedule.tsx) `Tasks` | U,B | Individual approved task export as `.ics`; no bulk export |
| FR-14.7 | P1 | Missing | [shared/domain.ts](../shared/domain.ts) `profile` | S | GitHub URL only, no project mapping |
| FR-14.8 | P1 | Partial | [server/app.ts](../server/app.ts) `analyze` | B | Company match only, no recruiter thread reconciliation |
| FR-14.9 | P1 | Missing | [server/db.ts](../server/db.ts) `Run` | S | No provider usage accounting |
| FR-14.10 | P2 | Conditional | [server/worker.ts](../server/worker.ts) `collect` | S | Additional authorized connectors require permission |
| FR-14.11 | P2 | Missing | [server/db.ts](../server/db.ts) `Search` | S | No saved-search alerts |
| FR-14.12 | P2 | Missing | [client/overview.tsx](../client/overview.tsx) `Analytics` | S | Skill counts only, no learning plans |
| FR-14.13 | P2 | Missing | [client/records.tsx](../client/records.tsx) `Editor` | S | No interview preparation workflow |
| FR-14.14 | P2 | Missing | [shared/domain.ts](../shared/domain.ts) `profile` | S | No portfolio readiness assessment |
| FR-14.15 | P2 | Missing | [server/db.ts](../server/db.ts) `Profile` | S | No isolated workspace owners |
| FR-14.16 | P2 | Missing | [server/app.ts](../server/app.ts) `dashboard` | S | No mentor grants |
| FR-14.17 | P2 | Missing | [client/records.tsx](../client/records.tsx) `Editor` | S | No reviewed form assistance |
| FR-14.18 | P2 | Partial | [client/main.tsx](../client/main.tsx) `App` | S | Local reminders only, external notifications deferred |
| FR-14.19 | P2 | Partial | [client/overview.tsx](../client/overview.tsx) `Analytics` | S | Basic metrics only, richer analysis deferred |
| FR-14.20 | P0 | Implemented | [client/discover.tsx](../client/discover.tsx) `SettingsPage` | S | Local review boundary excludes auto-apply, bulk sending, contact harvesting and bot bypass |

## SRC · Source boundaries and acquisition (§2)

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| SRC.1 | P0 | Implemented | [client/discover.tsx](../client/discover.tsx) `Discover` | S | Targets post links, manual external search, partial coverage disclaimer |
| SRC.2 | P0 | Implemented | [client/discover.tsx](../client/discover.tsx) `Review` | T19 | Candidate supplies authorized text and confirms rows |
| SRC.3 | P1 | Conditional | [server/db.ts](../server/db.ts) `Search` | S | No licensed index execution; check access, quotas and retention rights first |
| SRC.4 | P2 | Conditional | [server/worker.ts](../server/worker.ts) `collect` | S | Direct social access requires separate authorization |
| SRC.5 | P0 | Implemented | [server/worker.ts](../server/worker.ts) `collect` | S | Fixed Greenhouse host only; no social fetch, session cookies or profile automation |
| SRC.6 | P0 | Simulated | [server/worker.ts](../server/worker.ts) `fixture` | T07 | Static employer HTML fixture; no live generic page collection |
| SRC.7 | P0 | Unverified | [server/worker.ts](../server/worker.ts) `collect` | H | Greenhouse published jobs implemented, no fresh live test |
| SRC.8 | P1 | Missing | [server/worker.ts](../server/worker.ts) `collect` | S | Lever P0/P1 option absent, verify per-board permission |
| SRC.9 | P1 | Missing | [server/worker.ts](../server/worker.ts) `collect` | S | Ashby published board and compensation mapping absent |
| SRC.10 | P0 | Implemented | [client/discover.tsx](../client/discover.tsx) `Import` | I | Manual portal links and CSV exports accepted |
| SRC.11 | P2 | Conditional | [server/worker.ts](../server/worker.ts) `collect` | S | Workday, Instahyre, Naukri, Indeed and other feeds require site approval |
| SRC.12 | P0 | Implemented | [server/jobs.ts](../server/jobs.ts) `ingest` | T24 | Source refs and Mongo timestamps for CSV/manual jobs |
| SRC.13 | P1 | Partial | [client/schedule.tsx](../client/schedule.tsx) `Mailbox` | T11 | Pasted mail analysis, no automatic job alert ingestion |
| SRC.14 | P0 | Partial | [server/app.ts](../server/app.ts) `sources` | S | Board and priority entered by user, no durable permission record |
| SRC.15 | P0 | Implemented | [server/worker.ts](../server/worker.ts) `tick` | T08 | Due intervals enqueue work; zero disables periodic scans |
| SRC.16 | P0 | Partial | [server/worker.ts](../server/worker.ts) `collect` | S | 12-second timeout, 12 MB cap and redirect rejection; no provider pagination or quota accounting |
| SRC.17 | P0 | Partial | [server/index.ts](../server/index.ts) `loop` | S | Serial ticks per process, no cross-worker provider concurrency budget |
| SRC.18 | P0 | Partial | [server/worker.ts](../server/worker.ts) `collect` | S | JSON API and Cheerio text parsing; no JobPosting or robots policy for future HTML hosts |
| SRC.19 | P0 | Partial | [server/worker.ts](../server/worker.ts) `tick` | T07 | Blocked responses stop; HTML challenge not separately classified |
| SRC.20 | P0 | Partial | [server/worker.ts](../server/worker.ts) `tick` | S | Schema rejects malformed results, partial rows counted without individual reason |
| SRC.21 | P0 | Implemented | [server/jobs.ts](../server/jobs.ts) `ingest` | T02 | Normalize and preserve refs before dashboard scoring |
| SRC.22 | P0 | Partial | [server/app.ts](../server/app.ts) `dashboard` | T06 | Results evaluated and failures visible; missing stale state |
| SRC.23 | P0 | Partial | [client/discover.tsx](../client/discover.tsx) `Discover` | S | Six input groups and custom days; no synonym expansion |
| SRC.24 | P1 | Conditional | [server/db.ts](../server/db.ts) `Search` | S | No permitted URL/title/excerpt results, query-run metadata or duplicate counts |
| SRC.25 | P0 | Partial | [server/parse.ts](../server/parse.ts) `extract` | T20,T21 | Hiring, referral, ambiguous, repost and advice heuristics; limited ad recognition |
| SRC.26 | P0 | Partial | [server/parse.ts](../server/parse.ts) `extract` | T19 | Multi-role splitting, requirements, pay and deadline need review |
| SRC.27 | P0 | Partial | [server/parse.ts](../server/parse.ts) `extract` | T22 | Labeled poster and designated route; no relationship verification |
| SRC.28 | P0 | Partial | [shared/domain.ts](../shared/domain.ts) `url` | I | HTTP(S) validation alone does not corroborate employer/ATS ownership; no automatic following |
| SRC.29 | P0 | Partial | [server/db.ts](../server/db.ts) `Post` | T20 | Confirmation and source link only, no verification lifecycle |
| SRC.30 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `ingest` | T19,T20 | Post replay covered; uncertain cross-board links lack review queue |
| SRC.31 | P0 | Partial | [shared/domain.ts](../shared/domain.ts) `money` | U | Recognized INR pay can score without corroborating quotation |
| SRC.32 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `ingest` | T22 | Contact inferred from supplied route; not automatically messaged |
| SRC.33 | P0 | Partial | [client/overview.tsx](../client/overview.tsx) `Detail` | B | Manual application and draft actions; post deadline does not propose task automatically |
| SRC.34 | P0 | Partial | [server/parse.ts](../server/parse.ts) `extract` | S | Full raw description retained locally; minimize before sharing |

## NFR · Non-functional requirements (§4)

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| NFR.1 | P0 | Partial | [client/main.tsx](../client/main.tsx) `App` | B | Usability: responsive routes, fallback and retry, fresh browser checks blocked |
| NFR.2 | P0 | Partial | [server/app.ts](../server/app.ts) `route` | S | Maintainability: typed modules but inline handlers and persistence, loose Row and Object schemas |
| NFR.3 | P0 | Partial | [client/overview.tsx](../client/overview.tsx) `Feed` | S | Performance: local pages of 25 after full dashboard fetch; no measured load result |
| NFR.4 | P0 | Partial | [server/db.ts](../server/db.ts) `model` | T08 | Reliability: unique keys and leases, no proof of concurrent replay safety |
| NFR.5 | P0 | Partial | [server/app.ts](../server/app.ts) `messages` | T14 | Privacy: limited mail evidence, selective deletes and exports, full post text retained |
| NFR.6 | P0 | Implemented | [server/index.ts](../server/index.ts) `app.listen` | S | Authentication boundary: single-user loopback, origin checks in app.ts |
| NFR.7 | P2 | Missing | [server/db.ts](../server/db.ts) `model` | S | Hosted authentication and owner scoping absent; block shared hosting |
| NFR.8 | P0 | Partial | [server/db.ts](../server/db.ts) `uri` | S | Credentials: local environment config only, future OAuth and redaction untested |
| NFR.9 | P0 | Partial | [client/discover.tsx](../client/discover.tsx) `SettingsPage` | T11,T23 | Resilience: templates and manual fallback; no stale flag |
| NFR.10 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `ingest` | T15,T24 | Traceability: refs and history; incomplete correction and verification provenance |
| NFR.11 | P0 | Partial | [server/workflow.test.ts](../server/workflow.test.ts) `beforeAll` | U,I | Testability: isolated units, deterministic fixtures, Mongo required for REST suite |
| NFR.12 | P0 | Unverified | [client/ui.tsx](../client/ui.tsx) `Form` | B | Accessibility: labels and keyboard path present, contrast, focus and non-color cues need audit |
| NFR.13 | P0 | Unverified | [server/seed.ts](../server/seed.ts) `profile` | S | Public demo: illustrative roles and example addresses, review identifying profile details and captures before release |

## DEL · Architecture and delivery (§§5–10)

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| DEL.1 | P0 | Partial | [server/app.ts](../server/app.ts) `dashboard` | S | Aggregate dashboard substitutes for resource GETs; search-run and dedicated post confirmation APIs missing |
| DEL.2 | P0 | Partial | [server/db.ts](../server/db.ts) `tables` | S | Embedded history and local profile; missing activity ledger, integration settings and owner indexes |
| DEL.3 | P0 | Partial | [server/app.ts](../server/app.ts) `route` | I | Validated JSON and error responses, no unrestricted server-side destination parameter |
| DEL.4 | P0 | Unverified | [browser.mjs](../browser.mjs) `chromium` | B | Demo journey does not cover live board, duplicate corroboration or all evidence states |
| DEL.5 | P0 | Partial | [docs/CODEZERO_EXPERIENCE.md](../docs/CODEZERO_EXPERIENCE.md) `Remaining evidence` | S | Register reports insufficient verified activities; preserve genuine records only |
| DEL.6 | P0 | Unverified | [README.md](../README.md) `Run locally` | H | Public visibility, clean install, demo recording and interview readiness not verified |

## T · Acceptance tests (§7)

| ID | Priority | Status | Location | Evidence | Scope and limitations |
|---|---|---|---|---|---|
| T01 | P0 | Partial | [server/app.ts](../server/app.ts) `jobs` | I | Invalid batch returns 400, zero writes; error text not asserted |
| T02 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `ingest` | I | Replay with title correction; ref consistency not asserted |
| T03 | P0 | Implemented | [server/jobs.ts](../server/jobs.ts) `ingest` | I | Separate requisitions and distinct same-board external IDs |
| T04 | P0 | Implemented | [shared/domain.ts](../shared/domain.ts) `match` | U | Ineligible and 0.12 deficit |
| T05 | P0 | Implemented | [shared/domain.ts](../shared/domain.ts) `match` | U | Unknown pay, review and coverage 50 |
| T06 | P0 | Partial | [server/app.ts](../server/app.ts) `dashboard` | I | Score 100 to 70, explanation not asserted |
| T07 | P0 | Partial | [server/worker.ts](../server/worker.ts) `tick` | I | Mock 403, fixture proceeds, no UI assertion |
| T08 | P0 | Partial | [server/worker.ts](../server/worker.ts) `tick` | I | Expired lease replay, no actual process restart |
| T09 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `generate` | I | Name, role, skills, dedupe and edit; not every claim checked |
| T10 | P0 | Implemented | [server/jobs.ts](../server/jobs.ts) `followable` | U | Replied, bounced and opted-out suppressed |
| T11 | P0 | Partial | [server/app.ts](../server/app.ts) `analyze` | I | Disabled fetch and pasted mail; draft separately T09 |
| T12 | P0 | Implemented | [server/parse.ts](../server/parse.ts) `analyze` | U | 72 hours and absolute IST both yield 20 Dec 2026 07:50 UTC |
| T13 | P0 | Implemented | [server/parse.ts](../server/parse.ts) `analyze` | U | Vague evening, conflicting hours and missing day require review |
| T14 | P0 | Partial | [server/app.ts](../server/app.ts) `messages` | I | One event and task, reminder count not asserted |
| T15 | P0 | Implemented | [server/app.ts](../server/app.ts) `applications` | I | Two history events and backward rejection |
| T16 | P0 | Partial | [server/app.ts](../server/app.ts) `analyze` | I | Embedded instruction does not change stage or add task; unrelated case incomplete |
| T17 | P0 | Partial | [server/app.ts](../server/app.ts) `dashboard` | I | Empty and populated job counts only, seeded counts historical |
| T18 | P0 | Unverified | [README.md](../README.md) `Run locally` | H | Earlier archive at 082e166 only, no clean installation this run |
| T19 | P0 | Implemented | [server/parse.ts](../server/parse.ts) `extract` | I | Two roles share post ID without shared skills |
| T20 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `ingest` | I | Duplicate and repost classification, no persisted review queue assertion |
| T21 | P0 | Partial | [server/parse.ts](../server/parse.ts) `extract` | I | Advice rejected at preview, no direct write test |
| T22 | P0 | Partial | [server/parse.ts](../server/parse.ts) `extract` | I | Explicit email and URL extracted, no ownership verification |
| T23 | P0 | Partial | [server/worker.ts](../server/worker.ts) `tick` | I | Simulated failure plus import, no credential or partial-index exercise |
| T24 | P0 | Partial | [server/jobs.ts](../server/jobs.ts) `ingest` | I | Blank publication and discovery timestamp, no independent index date |
