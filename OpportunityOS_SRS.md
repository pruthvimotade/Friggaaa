# OpportunityOS
## Software Requirements Specification & Implementation Blueprint

**Version:** 1.1 (proposed; hiring-post-first discovery)  
**Date:** 18 December 2026  
**Author:** Pruthviraj Motade (candidate project concept)  
**Target:** Frigga Cloud Labs — Software Developer Intern assessment  
**Stack:** MongoDB, Express.js, React.js, Node.js (MERN)  
**Assessment deadline:** Sunday, 20 December 2026, approximately 1:20 PM IST.

> Product thesis: Turn the fragmented internship and job search process into a single, evidence-driven automation pipeline: discover hiring posts first, qualify opportunities, research, draft, track, respond and complete deadlines.

This specification defines the full product vision and a smaller, deliverable assessment MVP. All features are proposed; this is not a claim that the software or integrations are already implemented.

## 1. Introduction

### 1.1 Problem statement

Searching for a job involves repeated manual activities across job boards, employer career sites, contact databases, email and calendars. A candidate must discover relevant opportunities, eliminate duplicates, verify eligibility, research companies, identify appropriate professional contacts, personalize outreach, manage responses, track applications, parse assessment emails, remember deadlines and follow up. Fragmentation increases wasted effort and the risk of missing an opportunity.

The project originates from the author's own internship search: comparing Pune and Bengaluru companies, reviewing job descriptions, researching recruiters, drafting individualized emails, checking responses and managing multiple assessments.

### 1.2 Objectives

- Consolidate opportunities and their source evidence.
- Reduce repetitive search, filtering, data entry and reconciliation.
- Rank jobs using explainable candidate-specific criteria.
- Support responsible, relevant professional outreach without removing the user's control over sending.
- Convert recruitment communication into deadlines and actionable tasks.
- Track the complete application lifecycle, including uncertainty, failures and outcomes.
- Provide a useful working application even if a third-party integration is unavailable.

### 1.3 Users and scope

Primary user: an individual job seeker, initially a final-year engineering student.

Secondary future users: other job seekers, placement mentors and career coaches, with explicit permission and separate data access.

The initial product is a personal workspace, not a recruiting agency, bulk emailing platform, automated application bot or candidate database marketplace.

### 1.4 Scope terminology

- **P0:** Must-have for the assessment MVP.
- **P1:** Valuable next release; implement before submission only after P0 is tested.
- **P2:** Future product capability; document honestly as planned.
- **Verified:** Directly supported by the source or checked by a provider; not a synonym for guaranteed correctness.
- **Unknown:** Missing information, never an invented salary, recruiter or deadline.

## 2. Source strategy and integration boundaries

The platform is source-agnostic: each adapter emits the same standardized opportunity schema. **The primary discovery target is LinkedIn-style social hiring posts authored by recruiters, hiring managers, founders and employees, not LinkedIn's structured Jobs tab.** Employer career boards remain complementary sources and verification channels.

| Source | Proposed access | Release |
|---|---|---|
| LinkedIn social hiring posts (primary) | Discover candidate post links from permitted search-index results using keyword queries and freshness filters; user supplies or confirms authorized post details; follow only permitted external employer/application links. No unauthorized LinkedIn crawler, member-profile scraper, logged-in automation or session-cookie sharing. | P0 post import; P0/P1 search-index adapter if API access is available; P2 authorized direct connector |
| Employer career pages | Allowlisted public pages where automated retrieval is permitted: extract visible jobs or structured JobPosting data. | P0 one permitted fixture/live source |
| Greenhouse | Documented Job Board API for approved public published job boards. | P0 |
| Lever | Documented published job-postings endpoint, per employer board, subject to applicable use rules. | P0/P1 |
| Ashby | Documented public job board API, including compensation where published. | P1 |
| Workday, Instahyre, Naukri, Indeed and other portals | Check site-specific terms and approved feeds or APIs; otherwise use candidate-entered links/details or permitted exports. No assumption of a universal free search API. | P0 import; P2 conditional connectors |
| CSV/manual import | Accept user-provided records with source links and timestamps. | P0 |
| Email job alerts | Candidate-authorized Gmail import or pasted notification. | P1 |

LinkedIn explicitly prohibits unauthorized scraping and automated activity; its published Job Posting API is intended for approved posting partners, not a general candidate job-search API. An unofficial scraper is not a submission dependency. The MVP still demonstrates genuine automated collection from documented or permitted sources, rather than claiming all platforms have been integrated. The documented LinkedIn Posts API supports permission-controlled access such as author-based retrieval; it is not a general unrestricted keyword-search API. Public search-index coverage is partial, and search results do not constitute permission to scrape or reproduce the underlying post. Use only search results and content under the relevant provider/content-owner permissions.

### 2.1 Acquisition pipeline

1. User configures target companies, boards, roles, filters and source permissions.
2. The scheduler enqueues collection jobs for enabled sources.
3. The worker fetches permitted data using timeouts, bounded concurrency, pagination and request limits.
4. Adapter maps raw records into a normalized job model.
5. Validation rejects malformed data and records a reason.
6. Deduplication identifies repeated postings and preserves source provenance.
7. Matching engine evaluates eligibility and fit.
8. Fresh results become actionable opportunities; failed sources are visibly flagged.
9. User can repeat a scan without creating duplicate records.

### 2.2 Permitted scraper implementation

Use Node.js HTTP requests and Cheerio for static HTML. Prefer published JSON feeds and schema.org JobPosting data over brittle page selectors. Use a site-specific adapter only where the provider allows automated retrieval. Provide a domain allowlist, respect applicable terms, relevant robots directives, rate limits, response sizes and timeouts. Stop on access-denied responses, authentication walls or CAPTCHA; show the source as blocked/unavailable and do not circumvent it. Avoid taking authenticated browsing credentials. Store only necessary listing fields and evidence URLs. Keep fixtures for parser regression tests.

### 2.3 Social Hiring Post Discovery (primary product workflow)

Hiring posts often describe openings in everyday language, include instructions such as sending a resume to a designated recruitment inbox, and may be published before a formal vacancy is visible on a job board. OpportunityOS should detect and transform these posts into structured candidate opportunities.

**Keyword query builder**

Users configure groups, with synonyms and combinations:
- Hiring intent: hiring, we're hiring, opening, looking for, recruitment, immediate joiners, walk-in.
- Candidate: fresher/freshers, final-year/final year students, 2027 batch, graduate, 0–1 years, no experience required.
- Role: software developer, SDE, Java developer, backend, full-stack, software engineer intern, graduate trainee, apprentice.
- Location: Pune, Baner, Hinjawadi, Kharadi, Bengaluru, Mumbai, Hyderabad, remote.
- Exclusion/review: senior, manager-only roles, 3+ years mandatory, training/course advertisements, reposts lacking evidence, unrelated hiring posts.
- Freshness: recent discovery results (24 hours, 7 days, custom period). Separate the search provider's index freshness from an independently stated post date.

Example human-search queries (exact operators depend on search provider):

```
site:linkedin.com/posts "hiring" "freshers" "Pune"
site:linkedin.com/posts "final year" "software intern" "Pune"
site:linkedin.com/posts "2027 batch" "software developer" "intern"
site:linkedin.com/posts "no experience required" "backend" "Bengaluru"
```

**Source adapter and UI**

A server-side search-index adapter (e.g., a licensed search API such as Brave Search, subject to use/retention rights) issues the configured queries and returns permitted result metadata: URL, title, allowed excerpt, query, discoveredAt and source. Restrict results to relevant social-post URLs; never log into LinkedIn or use a hidden crawler to retrieve inaccessible post text. The user opens a candidate result and confirms/provides relevant details they are authorized to process. If indexed coverage, rights or API credentials are inadequate, provide a manual post import and seeded fiction-based demonstration. Record search-query runs, duplicates, failures and the partial-coverage disclaimer.

**Post-to-opportunity extraction**

1. Discover a social-post reference through the authorized index or user import.
2. Classify as actual hiring announcement, referral, repost, generic career advice, training/advertisement or ambiguous.
3. Extract employer, role, location, work arrangement, eligibility, skills, experience, graduation batch, requirements, compensation if disclosed, deadline, explicit application method, and any explicitly designated professional contact.
4. Extract poster role/relationship only if evidenced: recruiter, founder, employer employee, staffing partner, referrer, or unknown. Do not assume the poster is the hiring manager; distinguish the author from the employer and the named application contact.
5. If the post provides an external application URL, check the official employer/ATS domain against the allowlist; follow only permitted public links with server-side URL validation. Capture corroborating evidence and route uncertain destinations to user review.
6. Assess evidence: recent verified opening, user-confirmed hiring post, needs verification, stale/closed, or rejected as irrelevant. Preserve the post/link provenance and missing fields. Avoid copying full posts into a public database or demo.
7. Deduplicate the same post, repost and formal job listing by link/requisition and corroborated employer-role-location matching; leave uncertain matches for review.
8. Apply the existing eligibility and ranking engine; show the reason, missing facts, freshness and source type.
9. Identify the application mechanism: official form, explicitly provided recruitment work email, or other stated method. Prioritize the contact explicitly designated by the post; use approved enrichment or employer recruiting channel only if necessary. No guessed contact details or automated LinkedIn messages.
10. Create an application record, reviewable outreach draft (where appropriate), tasks and any explicitly stated deadline. Continue through the existing Gmail response, follow-up, assessment, and deadline workflow.

**Acceptance criteria:** a user-confirmed sample hiring post with two roles generates two separate opportunities under one source; the same post imported twice does not duplicate records; a repost without a confirmed vacancy is marked needs verification; an explicitly stated application email is kept as a designated contact only if suitable and permissioned; an unrelated result or unsupported salary claim does not enter the eligible feed.

## 3. Functional requirements

### FR-01 — Candidate profile [P0]

- Create/edit name, graduation year, education, CGPA, skills, experience, projects, achievements, links and availability.
- Define desired job types (internship, apprenticeship, trainee, full-time), eligible years, locations, remote/hybrid/on-site preferences, minimum compensation and excluded companies.
- Maintain a verified achievement bank and resume attachment/version references.
- Recalculate opportunity scores when profile preferences change.
- Acceptance: a 2027 candidate changing preferred locations sees updated rankings without re-fetching unrelated listings.

### FR-02 — Job search and discovery [P0]

- Configure social hiring-post searches using intent, candidate, role, location, freshness, and exclusions; prioritize hiring posts over Jobs-tab listings.
- Configure searches for SDE, backend, Java, full-stack, AI/ML, graduate and intern roles.
- Add company domains or ATS board identifiers and source priority.
- Import user-provided hiring-post information via form, text/CSV or saved link, with poster role, explicitly designated application contact, original source, and external destination when available.
- Trigger manual scan and display last successful scan, next run and new/updated counts.
- Normalize title, company, description, job type, location, work mode, salary/stipend, experience, graduation year, skills, source URL, requisition ID, published date, expiry and discovery time.
- Search text and filter by location, role, experience, freshness, score or eligibility.
- Mark source fields unknown when absent. Separate posting date, discovery date and last verification date.
- Acceptance: a live permitted adapter imports genuine published jobs; a fixture/import path works independently of network access.

### FR-03 — Cross-source deduplication and freshness [P0]

- Exact match by source external ID and canonical source URL.
- Where available, match employer requisition IDs.
- Compare normalized employer, title, location and job type; use similarity only to suggest uncertain merges.
- Keep every source reference attached to the canonical opportunity.
- Allow manual merge/unmerge; never merge two distinct requisitions solely because titles match.
- Detect updates and highlight changed requirements.
- Flag removed, expired, unverified or stale listings separately. Do not mark jobs closed after a failed source scan.
- Acceptance: importing the same record twice produces one canonical opportunity, and two genuine requisitions remain separate.

### FR-04 — Eligibility and matching engine [P0]

Extract explicit requirements using rules and optional structured LLM extraction. Candidate-specific requirements are evaluated separately from preferences.

Eligibility outcomes: Eligible, Ineligible, Needs review.

Hard filters: explicit graduation year, degree/branch, experience range, minimum CGPA, relocation restrictions and joining availability if stated. Unknown fields require review; they do not silently become true.

Ranking after hard-filter evaluation (initial tunable heuristic):

| Component | Points |
|---|---:|
| Skills match | 35 |
| Role relevance | 20 |
| Location/work-mode preference | 15 |
| Experience/seniority fit | 10 |
| Job freshness | 10 |
| Known compensation fit | 10 |

When a nonmandatory component is unknown, show missing evidence and use the known weights only, with a coverage indicator. Do not compare an unknown salary to a confirmed one without showing this uncertainty. Return matched skills, missing skills, disqualifying requirements and exact evidence. Allow favorite/override with reason.

Acceptance: CGPA 8.38 is correctly rejected against explicit minimum 8.5, with explanation; a missing CGPA requirement is not fabricated.

### FR-05 — Company intelligence [P0 basic, P1 enhanced]

- Group jobs by company, canonical name and official domain; distinguish author, employer, recruitment agency and hiring contact.
- Company watchlist and target notes.
- Record verified product/domain, locations, technology mentions and official careers page, with source URLs and verification date.
- List current jobs, prior applications, outreach status and response history.
- AI-assisted company summary only from collected evidence, with missing data clearly indicated.
- Compensation research is optional and separately labeled by evidence quality and date.
- Acceptance: two opportunities from the same employer point to one company record and a shared history.

### FR-06 — Contact discovery and verification [P0 manual, P1 provider]

- Prioritize the explicitly designated application contact in a user-confirmed or authorized hiring post, then role-relevant public company recruitment channels. A poster or republisher is not automatically a recruiter.
- If a contact is not present, permit a company-specific search using user-approved providers (e.g., Apollo people search, Hunter domain search/finder) under their applicable access and use rules.
- Filter work contacts by employer, relevant recruitment role and disclosed hiring region when available.
- Store professional contact only: name or functional role, company, work email if lawfully available, source, verification date/status and relevance rationale.
- Avoid personal addresses, phone numbers, sensitive data, speculative email guesses, scraping employee profiles, or asking the user for LinkedIn session credentials.
- Distinguish verified, likely, unverified, invalid and suppressed; never imply provider verification guarantees delivery.
- Permit contact import/edit/delete and select a small number of relevant contacts.
- Provider unavailable: show reason, allow employer recruitment inbox or official application link, and never manufacture an address.
- Acceptance: unknown email prevents sending; a bounced/invalid contact is suppressed.

### FR-07 — Personalized outreach [P0 local drafts, P1 Gmail]

- Select opportunity/contact/resume version and email intent: internship inquiry, role-specific referral request, application follow-up or assessment submission.
- Generate a concise subject and body referencing only verified candidate achievements and supported details of the role/company.
- Template fallback when AI is unavailable; optional LLM produces structured drafts, not authority to send.
- Review, edit, preview, copy/export, save, approve or reject each draft.
- Check duplicate contact/opportunity outreach and prior replies/bounces/suppression before any external draft or send.
- Use verified links and attachments only; keep private resumes out of public repositories and demo data.
- Gmail integration creates actual drafts only after a connected candidate requests it. Sending is a separate explicit confirmation and is never enabled silently.
- Acceptance: generating twice without a new version does not create duplicate external drafts; the candidate can verify and modify all claims.

### FR-08 — Application lifecycle [P0]

Track separate application and outreach state.

Application path: Discovered → Shortlisted → Applied → Screening → Assessment → Interview → Offer / Rejected / Withdrawn / Closed.

Outreach path: None → Drafted → Approved → Sent → Replied / Bounced / Suppressed.

A company may have several applications. Support notes, evidence links, status dates, history and correction. A reply does not automatically mean an interview; an invitation does not mean an offer. Show transitions and capture manual overrides.

Acceptance: changing a stage creates a dated history event; an important email can suggest a transition that the user confirms.

### FR-09 — Inbox intelligence [P0 pasted email, P1 Gmail sync]

- Paste authorized recruitment email text and received timestamp; parse explicitly selected recruitment messages through Gmail after OAuth connection in P1.
- Classify as acknowledgment, question, assessment, interview, rejection, offer, bounce, general update or unrelated.
- Match a message to an application using email thread, company, role or requisition; ambiguous matches enter review.
- Extract company, subject, requested action, assessment links, dates, duration, deadline text and supporting sentences.
- Filter unrelated/private content; save minimum necessary excerpt with user approval, not the entire inbox.
- Deduplicate by message/thread IDs and extracted event identity.
- Never execute links or instructions from an email automatically. Treat email text as untrusted input, not application commands.
- Acceptance: a Frigga-style assessment email produces a proposed assessment event, deadline evidence and checklist; a newsletter does not change an application.

### FR-10 — Deadlines, tasks and calendar [P0]

- Extract absolute or relative dates, e.g. 72 hours from received timestamp.
- Use timezone-aware calculation with candidate timezone (Asia/Kolkata initial setting), store UTC and display local time.
- Preserve original date phrase and message timestamp.
- Flag ambiguous phrases such as "Sunday evening" without an exact time, conflicting deadlines or missing timezone. Require review; do not manufacture precision.
- Create tasks with title, deadline, priority, source, status, checklist, dependencies and notes.
- Calendar/timeline view, overdue and upcoming views, daily priorities, in-app reminder and configurable thresholds.
- Export approved deadlines as .ics calendar events (P1); push/email reminders with consent (P2).
- Acceptance: 17 December 2026 1:20 PM IST + 72 hours = 20 December 2026 1:20 PM IST. An ambiguous deadline is visibly marked.

### FR-11 — Follow-up assistant [P0 suggestion, P1 automation]

- Identify applications needing a timely follow-up according to user-defined cadence.
- Suppress recipients with responses, bounces, declined contact, prior duplicate outreach or opted-out status.
- Recommend appropriate follow-up context based on prior authorized conversation.
- Use a review queue and one explicit confirmation per send; enforce cooldowns and user-configured limits. No unattended bulk sending, automatic form submission or automated social messages.
- Acceptance: a replied thread is not recommended for a generic unanswered follow-up.

### FR-12 — Dashboard and analytics [P0]

- Today: new relevant jobs, pending drafts, upcoming deadlines, overdue tasks, active applications.
- Application Kanban and chronological activity timeline.
- Job feed with fit reasons and freshness badges; company and contact details.
- Filters by status, location, source and date range.
- Funnel counts (discovered, shortlisted, applied, interviewed, offers).
- Outreach outcomes with denominators; distinguish responses from positive responses.
- Weekly trends, average response time when measurable, source performance and relevant skill gaps.
- Source-status panel: last run, fetched/updated/merged/rejected counts, failures, retry next time.
- Empty/error states and links for evidence; no fake metrics.
- Acceptance: dashboard derives all counts from stored records and shows zero/unknown appropriately.

### FR-13 — Workflow and reliability engine [P0]

- A MongoDB-backed work queue drives collection and extraction; no mandatory Redis for MVP.
- Task identity/idempotency keys prevent duplicate scheduled jobs; worker claims pending records atomically using a lease that expires on interruption.
- Task states: queued, running, succeeded, retry scheduled, failed, cancelled; record attempts, safe error codes, timestamps and duration.
- Retry temporary network errors with bounded backoff; do not repeatedly retry blocked sources, validation failures or revoked credentials.
- Schedule periodic jobs; persist job history and support manual re-run and cancellation.
- Log redacted events; a failure on one source does not stop other sources.
- Acceptance: one simulated unavailable source does not prevent processing the remaining sources, and a failed job appears in the UI.

### FR-14 — Settings, data control and future enhancements [P0/P2]

- P0: preferences, integration status, profile edits, local demo data reset, job/task exports, user approval controls and privacy settings.
- P1: resume variants and fit recommendations; calendar export; optional GitHub project evidence mapping; recruiter reply matching; basic provider usage counters.
- P2: additional authorized source adapters, saved-search alerts, skill-gap learning plans, interview prep, portfolio readiness, multi-user isolated workspaces, mentor access with permission, application form assistance with candidate review, notifications, richer analytics.
- Not in scope: auto-applying to arbitrary websites, submitting inaccurate forms, harvesting personal contact data, bypassing bot protections, or creating an unbounded cold-email system.

## 4. Non-functional requirements

| Requirement | Target / acceptance |
|---|---|
| Usability | Responsive React dashboard; meaningful empty/loading/error states; key workflow usable without an API key. |
| Maintainability | Modular monolith with separate routes, controllers, services, schemas, repositories, adapters and workers; typed interfaces and documented configuration. |
| Performance | Target pagination of 25–50 items and indexed queries; report measured results rather than promise scale without tests. |
| Reliability | Unique indexes, validated state transitions, idempotent imports, durable jobs, bounded retries, graceful source failure. |
| Privacy | Candidate-approved inbox access; no personal contact scraping; minimize retained data; deletion/export; fictional demo data. |
| Authentication | Single-user local demo initially; authentication and owner-scoped data required before exposing real private workspace on the internet. |
| Credentials | External API secrets remain server-side, not in React, logs, commits or screenshots; use environment configuration and OAuth consent where applicable. |
| Integration resilience | Every provider has a status and fallback. LLM unavailable: deterministic extraction/templates. Source unavailable: import or last known data with stale flag. |
| Traceability | Each job, contact, score explanation and extracted deadline retains provenance and date; record manual corrections. |
| Testability | Unit tests for algorithms; integration tests for REST and DB operations; deterministic fixtures independent of external credentials. |
| Accessibility | Standard keyboard-accessible forms, readable labels and contrast; avoid color-only indicators. |
| Public demo | Use synthetic recruiter contacts, job fixtures or permitted public postings, redacted logs and no real inbox or credentials. |

## 5. Technical architecture

### 5.1 Stack

- React + Vite + TypeScript: dashboard, filters, boards, timelines, review workbench.
- Node.js + Express: REST APIs, integration services, validations and error handling.
- MongoDB + Mongoose: normalized entities, audit events, task queue and indexes.
- Zod: input validation and structured extraction outputs.
- Cheerio: parsing permitted HTML sources; native fetch/axios for supported APIs.
- date-fns or equivalent timezone-aware date utilities; deterministic relative deadline parsing.
- node-cron or equivalent scheduler, MongoDB-backed worker loop; optional Redis/BullMQ in later scaling.
- Optional LLM adapter (bring own key) for summarization/extraction/drafts; deterministic fallback.
- Tests: Vitest/Jest, Supertest, MongoDB test database; optional Playwright for UI smoke tests.
- GitHub, environment example, seeded demo, executable setup commands.

### 5.2 Component flow

```
React Dashboard
     ↕ REST
Express API
 ├─ Profile & Preferences
 ├─ Opportunity + Company Services
 ├─ Deduplication + Eligibility + Ranking
 ├─ Contact + Draft Review
 ├─ Inbox + Deadline + Task Services
 ├─ Source Adapter Registry
 └─ Workflow Scheduler & Worker
             ↕
          MongoDB
             ↕
  Approved connectors / allowed sources
```

Keep frontend-facing operations synchronous where quick. Schedule external scans and substantial processing asynchronously. Use the same normalization and matching pipeline for API, HTML and manual records.

### 5.3 Repository structure

```
opportunityos/
  client/
    src/
      pages/ components/ features/ api/ hooks/
  server/
    src/
      config/ middleware/ routes/ controllers/
      modules/
        profiles/ companies/ opportunities/ matching/
        contacts/ outreach/ inbox/ deadlines/ analytics/
      integrations/
        sources/ contactProviders/ gmail/ ai/
      workers/ jobs/ utils/ tests/
    scripts/seed.ts
  docs/
    architecture.md
    testing.md
    code0-experience.md
  .env.example
  README.md
```

### 5.4 MongoDB collections and relationships

All personal records have an ownerId in multi-user deployments. Use MongoDB references for cross-entity relationships.

| Collection | Important fields |
|---|---|
| profiles | ownerId, education, skills, experience, verifiedAchievements, preferences |
| companies | normalizedName, domain, description, evidence, updatedAt |
| opportunities | companyId, externalIds, title, location, description, requirements, compensation, provenance, dates, freshness |
| sources | type, boardIdentifier/allowed URL, enabled, lastSuccessfulRun, status |
| hiringPostReferences | sourceId, sourceUrl, authorized metadata, keywordQuery, discoveredAt, statedPublishedAt, posterRole, extractionStatus, userConfirmedAt, designatedContactId, externalApplyUrl, linkedOpportunityIds |
| savedSearches | ownerId, keywordGroups, targetLocations, freshness, excludes, schedule, lastRun, active |
| contacts | companyId, role, professionalEmail, provider, source, verificationStatus, suppressed |
| applications | opportunityId, ownerId, stage, statusHistory, notes, appliedAt |
| outreachDrafts | applicationId, contactId, subject, body, resumeReference, status, externalDraftId, dedupeKey |
| inboxEvents | messageId, threadId, ownerId, applicationId, classification, evidence, extractedAt |
| tasks | applicationId, inboxEventId, deadlineUtc, timezone, originalDeadline, reviewRequired, checklist, status |
| workflowJobs | kind, payload, dedupeKey, state, attempt, runAfter, leaseUntil, result, safeError |
| activityEvents | entityType, entityId, action, timestamp, actor, redactedDetails |
| integrationSettings | ownerId, provider, connectedStatus, credentialReference, scopes |

Indexes: source external ID, canonical company domain where verified, opportunity status/date, job dedupe key, owner + application opportunity, task deadline/status, message ID per owner, workflow runAfter/state, outreach recipient/application and dedupe key. Similarity candidates are not assumed unique until resolved.

### 5.5 REST API outline

| Method and endpoint | Purpose |
|---|---|
| GET/PUT /api/profile | Candidate profile and preferences |
| GET/POST /api/sources | Source configuration |
| GET/POST /api/searches | Saved keyword searches |
| POST /api/searches/:id/run | Enqueue permitted search-index query |
| GET /api/hiring-posts | Candidate social-post links and evidence status |
| POST /api/hiring-posts/import | Import authorized user-provided post details |
| POST /api/hiring-posts/:id/confirm | Review extraction and convert to one or more opportunities |
| POST /api/sources/:id/scan | Enqueue authorized scan |
| GET /api/workflows | Collection/activity logs |
| POST /api/opportunities/import | Validated imported record |
| GET /api/opportunities | Paginated, filtered job feed |
| GET /api/opportunities/:id | Source evidence, match result |
| POST /api/opportunities/:id/evaluate | Recompute eligibility and ranking |
| GET/POST /api/companies | Company watchlist and records |
| GET/POST /api/companies/:id/contacts | Relevant contacts |
| POST /api/contacts/:id/verify | Optional provider verification |
| GET/POST /api/applications | Create/list application |
| PATCH /api/applications/:id/stage | Validated status change |
| POST /api/outreach/drafts | Generate local reviewed draft |
| PATCH /api/outreach/drafts/:id | Edit/approve draft |
| POST /api/inbox/analyze | Analyze user-provided authorized email |
| GET/POST /api/tasks | Upcoming tasks and deadlines |
| PATCH /api/tasks/:id | Complete or correct task |
| GET /api/dashboard | Derived overview counts |
| GET /api/analytics | Funnel and outcomes |
| P1: /api/integrations/gmail/* | Connect, sync selected emails, export approved drafts |

For endpoint errors use meaningful HTTP status codes, structured validated errors and safe messages. No endpoint accepts arbitrary untrusted URLs for unrestricted server-side requests.

## 6. Demonstration workflow

1. Create a candidate profile (final-year, 2027 graduate, Java/backend, Pune/Bengaluru, internship preference).
2. Search social hiring posts through a permitted index adapter if configured; review/confirm a fictional hiring-post import with explicit role, application instructions and requirements. Run a real permitted published-job source scan for corroboration; also import a duplicate opportunity.
3. Observe one canonical job and separate source references.
4. Compare an eligible role, explicit CGPA mismatch and unknown requirements.
5. Open company profile and select a fictional verified-work-contact demo record or official recruitment channel.
6. Generate and edit a personalized draft from verified profile facts. Do not send actual email in the demo.
7. Add an application and change its stage.
8. Paste a fictional assessment email sent at 1:20 PM IST on 17 December, saying "within 72 hours." See deadline 1:20 PM IST on 20 December and checklist.
9. Open calendar and pending tasks.
10. Simulate one source failure; show that the scan records failure and other sources still work.
11. Show tests, architecture and Code0 experience record.

## 7. Acceptance tests

| Test ID | Scenario | Expected result |
|---|---|---|
| T01 | Invalid required import field | 400 with validation error; no invalid record |
| T02 | Same external record imported twice | One canonical opportunity, consistent source references |
| T03 | Same title, different requisition | Distinct records |
| T04 | Candidate CGPA below explicitly stated cutoff | Ineligible with correct reason |
| T05 | Missing compensation/eligibility evidence | Unknown/needs review, no fabricated values |
| T06 | Changed preference | Score recalculated with reason |
| T07 | Source blocked or network timeout | Visible unavailable/retry state, no false job closures |
| T08 | Worker retries/restarts | No duplicate durable result |
| T09 | Draft generated from profile and job | Editable; claims trace back to profile/job |
| T10 | Bounced or previously replied contact | Generic follow-up suppressed |
| T11 | Gmail not connected/AI unavailable | Local templates and pasted email demo still work |
| T12 | 72-hour relative deadline | Exact timezone-aware calculation |
| T13 | Ambiguous date phrase | Manual review required |
| T14 | Duplicate email import | One inbox event/task, no duplicate reminders |
| T15 | Valid lifecycle update | Stored stage and audit event |
| T16 | Unrelated email or embedded instruction | No unauthorized action or stage change |
| T17 | Seeded dashboard | Counts reflect DB records only |
| T18 | Development workflow | User can run documented setup and tests from a clean checkout |
| T19 | One hiring post describes two roles | Two unique opportunities share source provenance |
| T20 | Duplicate post or repost | Duplicate source suppressed or possible match queued for review |
| T21 | Generic career advice/course advertisement | Rejected or review status, not promoted as open job |
| T22 | Post gives explicit work email or external application link | Verified application route captured; unknown contact remains unknown |
| T23 | Partial index, blocked source or missing search credential | Honest source status and manual import fallback; no unauthorized scraping |
| T24 | Search freshness differs from published date | Distinct dates; age uncertainty visible |

## 8. Delivery plan — 17–20 December assessment window

### Milestone A — Friday: foundation and real job collection

Initialize MERN project, MongoDB schemas, seed fixture, profile, hiring-post import and extraction, keyword query builder, permitted job board adapter, list and dedupe. Add the search-index adapter if credentials are available. Install Code0 and index the repository; use it to understand dependencies and review a development plan.

### Milestone B — Saturday morning: matching and management

Finish eligibility and ranking, company page, application state model, deadline/calendar scaffolding. Test exact duplicate and hard-rule cases. Use Code0 to analyze schema, validate API design and trace feature dependencies.

### Milestone C — Saturday afternoon/evening: communication and reliability

Implement local outreach review, email paste parsing, deadline/task creation and workflow logs. Add optional real contact/Gmail connectors only if credentials are already available and P0 is working. Document source failures, no-API fallback, verification. Use Code0 to investigate a genuine issue and review actual tests.

### Milestone D — Sunday early morning: release

Freeze features, fix defects, run tests, verify clean install, polish actual screenshots and README, record short demo, review all evidence and ensure source/data hygiene. Publish public GitHub repository excluding personal data, secrets and generated artifacts. Target completion before 11:30 AM IST (buffer before 1:20 PM deadline).

## 9. Mandatory Code0 evidence

Record 3–5 actual activities in docs/code0-experience.md. Do not invent usage.

Suggested log template: date, task, Code0 capability or prompt, tool finding, selected implementation, independent verification commands/results, final outcome and source files or commit.

Candidate activities:
1. Review repository architecture and dependency map.
2. Trace collection → normalization → deduplication → matching workflow.
3. Investigate a real error or API inconsistency.
4. Review tests for edge cases and verify behavior independently.
5. Review final changes and README against actual implementation.

Code0 is mandatory for Frigga's assessment; using a different AI assistant does not substitute for genuine Code0 activity.

## 10. Definition of done

- Working MERN app with persistent database and meaningful backend logic.
- At least one genuine permitted live job-discovery source plus a working social hiring-post import, extraction, keyword query builder and fallback. The search-index adapter is live only if credentials and applicable permissions are available.
- End-to-end path from source/import to canonical opportunity, eligibility ranking, draft, application and deadline.
- Tested validation, duplicate handling, deadline calculation, failure paths and API/database behavior.
- Honest documentation of what was implemented versus planned.
- Public GitHub repository, architecture, setup/run instructions, screenshots/demo, test instructions, known limitations, and 3–5 genuine Code0 usage examples.
- Ability to explain every component in interview.

## 11. Reference documentation

- LinkedIn: prohibited automation and scraping guidance — https://www.linkedin.com/help/linkedin/answer/a1341387/prohibited-software-and-extensions
- LinkedIn job posting API access — https://learn.microsoft.com/en-us/linkedin/talent/job-postings/api/overview
- LinkedIn Posts API (permission-controlled retrieval) — https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api
- Brave Search API documentation — https://api-dashboard.search.brave.com/documentation/services/web-search
- Greenhouse Job Board API — https://developers.greenhouse.io/job-board.html
- Lever published jobs API — https://github.com/lever/postings-api
- Ashby public job boards — https://developers.ashbyhq.com/docs/public-job-posting-api
- Apollo People Search (does not itself return emails; enrichment access/credits may be separate) — https://docs.apollo.io/reference/people-api-search
- Hunter API reference, domain search/finder/verifier — https://hunter.io/api-documentation
- Gmail message listing and OAuth prerequisites — https://developers.google.com/workspace/gmail/api/guides/list-messages
- Gmail draft creation and management — https://developers.google.com/workspace/gmail/api/guides/drafts
- Frigga CodeZero workflow — https://www.frigga.cloud/docs/code0/how-code0-works
- Code0 extension — https://marketplace.visualstudio.com/items?itemName=frigga.code0

External integrations require their applicable terms, access authorization, quotas, and potentially paid credentials. They are not guaranteed to be available by the assessment deadline. The software should provide a transparent fallback instead of misrepresenting mock functionality as live automation.
