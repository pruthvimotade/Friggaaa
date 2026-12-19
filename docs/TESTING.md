# Verification record

On the development Mac with Node 22.19, npm 11.6 and local MongoDB 8.0.12, `npm test` reported **32 passed, 0 failed, 0 skipped**. Vitest runs server/workflow.test.ts. Supertest uses the actual Express app and an isolated randomly named database dropped after testing. Run `npm run lint`, `npm run typecheck` and `npm run test:e2e` from the root.

Chrome passed navigation and page overflow checks at 1440, 1280, 768 and 390 px. The 1280 px journey checked search focus, import, Applied persistence, draft generation and save, message association, the 72-hour deadline, calendar reload, stage update, profile persistence and retry after a simulated outage. The two 503 console messages during the outage are deliberate. Theme persisted across reload. [Desktop](overview.png) and [mobile](mobile.png) are actual seeded QA captures.

## SRS traceability

Each ID except T18 maps to a named passing test. Tests cover the stated examples, with separate live and browser checks where indicated.

| ID | Implementation | Verified behavior |
|---|---|---|
| T01 | app /jobs | Invalid row rejects batch before inserts |
| T02 | jobs.ingest | Replayed external ID updates one job |
| T03 | jobs.ingest | Distinct requisitions and postings retained |
| T04 | domain.match | 8.38 vs 8.5 fails by 0.12 |
| T05 | domain.match | Missing pay and hard evidence remain unknown |
| T06 | app /profile and dashboard | Location change rescored 100 to 70 |
| T07 | worker.tick | Mock 403 isolated, fixture runs, existing job kept |
| T08 | worker.tick | Expired lease replay produces one durable result |
| T09 | jobs.generate and /drafts | Actual profile and role, editable, duplicate suppressed |
| T10 | jobs.followable | Replied, bounced and opted-out contacts suppressed |
| T11 | parse.analyze and drafts | Local message processing with fetch disabled and local template workflow |
| T12 | parse.analyze | Relative and absolute dates agree in UTC and browser IST |
| T13 | parse.analyze | Sunday evening, conflicting hours and missing day require review |
| T14 | app /messages | Two confirmations produce one message and task |
| T15 | app /applications | History persists, backwards move needs reason |
| T16 | app /analyze | Embedded instructions leave stage and tasks unchanged |
| T17 | app /dashboard | Empty and populated counts agree with DB. Seed smoke returned 24 jobs, 9 applications, 6 tasks |
| T18 | root scripts | Clean Git archive, offline npm ci from cache, lint, tests, build, seed and HTTP startup |
| T19 | parse.extract and jobs.ingest | Two roles share a source without spreading skills |
| T20 | parse.extract and jobs.ingest | Post replay deduplicates and repost goes to review |
| T21 | parse.extract and Discover | Course advice rejected at preview |
| T22 | parse.extract | Explicit route captured and absent contact stays absent |
| T23 | worker and Discover | Failed simulation still permits manual import. Index status visible, no index credentials used |
| T24 | jobs.ingest | Discovery time present with publication unknown |

Other checks cover invalid keys, timestamps, URLs, board paths, grade and experience ranges, aliases, multiple cities, compensation, CSV replay, retries, business days, local tomorrow, cross-origin rejection, blocked contacts and event-only confirmation.

## Separate checks

- Live public Greenhouse board `greenhouse` returned 19 jobs. First implementation collapsed them to 13 by shared requisition. After the fix two scans in a fresh verification DB gave 19 added then zero added and 19 refreshed.
- Running the fictional seed twice preserved counts. Boot against an unavailable port exited 1. Readiness via Vite returned true with MongoDB connected.
- Clean install at 082e166 used a fresh archive with cached packages and passed the then-current 30 tests. The expanded suite and browser flow were run in the working project.
- Vite and esbuild completed with nonfatal dependency directive, annotation and large client chunk warnings. ESLint 9 and a transitive dependency showed deprecation warnings at install.

## Limits

No external Gmail, licensed index, contact provider, full accessibility audit, load test, power-loss test or cross-browser certification. Lease expiry is simulated in MongoDB. The browser journey uses the accessible stage selector. Drag interaction, all combinations of date language and every CSV mapping are not exhaustively tested.
