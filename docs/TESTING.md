# Verification record

## Current working-tree verification · 20 December 2026

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 101 passed across 7 files |
| `npm run build` | Passed |
| `npm run test:e2e` | Passed: four viewport navigation checks, workflow journey, outage recovery, discovery replay and calendar `.ics` download |

E2E used Chrome and a disposable local MongoDB database, which the harness removed afterward. Provider credentials and live external services were not used. Build completes with dependency directive/annotation warnings and a large-client-chunk warning. The two HTTP 503 console messages in E2E are the deliberate outage/retry test. These results supersede the earlier blocked attempts below.

## Historical Stage 3 · Company and contact intelligence

Typecheck, lint and build exited 0. Vite warned about the 1,013.16 kB minified client bundle. `npm test` exited 1 with 49 passing and 40 skipped out of 89. All 11 new provider fixture tests passed. Local MongoDB setup returned `connect EPERM 127.0.0.1:27017` before the workflow suite could start, including the new approval, quota, deduplication and invalid-address suppression case.

At this historical snapshot, `npm test` was expected to reach 89 cases with MongoDB available; browser E2E had not run after the setup failure. No live provider calls were made. Current results are in the first section.

## Historical Stage 2 · Resume versions and matching

Typecheck, lint and build passed. The main client bundle was 1,008.71 kB minified and Vite warned about chunk size. `npm test` exited 1 with 38 passed and 39 skipped out of 77. The MongoDB setup hook returned `connect EPERM 127.0.0.1:27017`. The six new offline tests passed for PDF handling, version identity, project evidence, matching, consent, fallback and stubbed embeddings. The new resume API lifecycle test was among the 39 blocked cases.

At this historical snapshot, the 77-case suite was blocked by MongoDB setup. Browser QA was not rerun. The earlier user-verified 70-test result applies only to Stage 1.

## Historical Stage 1 implementation · 20 December 2026

**User-verified local result** — After implementation, the user ran `npm test` in VS Code and reported **70 passed, 0 failed, 0 skipped**. This covers the unit, provider and MongoDB workflow suites. Browser verification is separate.

**Earlier isolated E2E attempt** — `npm run test:e2e` exited 1 in the agent environment. The client and server built, then the MongoDB preflight in qa.mjs returned `connect EPERM 127.0.0.1:27017`. The harness stopped before seeding, starting the QA server, opening Chrome or capturing screenshots. The current successful run is recorded above.

The user reported **46 passed, 9 failed, 0 skipped** locally before implementation (55 tests). The agent baseline below ran in a different environment. At that point, the Stage 1 suite retained those 55 tests and added 15 cases. No assertion was removed, skipped or relaxed. Later additions bring the current suite to 101 passing tests.

| Command | Exit | Post-implementation result in agent environment |
|---|---|---|
| `npm run typecheck` | 0 | No TypeScript diagnostics |
| `npm run lint` | 0 | No ESLint diagnostics |
| `npm test` | 1 | 19 discovery and 13 unit passed. All 38 workflow cases skipped after MongoDB setup failed with EPERM at 127.0.0.1:27017. No failing assertions among executed cases. |
| `npm run test:e2e` | 1 | Build completed. Disposable MongoDB preflight returned EPERM before seeding, application startup, Chrome or screenshots. |
| `npm run build` | 0 | Client 1,003.17 kB minified, 305.52 kB gzip. Server 53.1 kB. Dependency directive, annotation and large chunk warnings remain. |

### Local verification checklist

1. Completed locally by the user. All 70 tests passed, including cancellation, lease reclamation, conflicting roles, expiry and index authorization.
2. With Chrome installed and port 4104 free, run `npm run test:e2e`. Require the four navigation widths, existing application journey, keyboard and mobile search fallback, simulated failure and two fixture runs producing only one vacancy. Look for “Passed discovery fallback, failure and replay” and “Journey passed”. Confirm a new timestamped screenshot directory and unchanged earlier captures.
3. Provider tests use stubs. Live provider behavior and external permissions remain unverified. No key is required for either command. Never seed or reset an existing workspace to verify these flows.

The QA harness disables Brave in child processes, checks the generated database name and emptiness before seeding, stops the QA child before dropping the disposable database and covers seed failure in cleanup. This supersedes the earlier cleanup limitation.

## Stage 1 discovery contracts · 20 December 2026

Before provider implementation, `npm run typecheck` and `npm run lint` exited 0. `npm test` exited 1 with 18 passed, 3 failed and 34 skipped (55 total).

- All seven unit tests and 11 of 14 stubbed discovery cases passed. The two Lever cases and one Ashby case failed because the current board parser rejects provider-prefixed tokens before fetch. The new tests specify [Lever pagination](https://github.com/lever/postings-api) and [Ashby listing visibility](https://developers.ashbyhq.com/docs/public-job-posting-api). Legacy [Greenhouse board](https://docs.greenhouse.io/job-board.html) behavior uses synthetic responses.
- The MongoDB setup hook returned `connect EPERM 127.0.0.1:27017` even with expanded permissions. All 25 existing and nine new workflow cases were skipped. Scheduling, cancellation, lease loss, bounded retry, identity, expiry and index permission assertions remain unverified. Index tests use dummy configuration and require explicit [result storage rights](https://brave.com/search/api/).
- No live provider calls or browser run in this step. Re-run the suite with loopback database access before assessing workflow behavior. Keep the test database random and disposable.

## Stage 0 baseline · 20 December 2026

Working tree based on 525686b, branch `code0/opportunityos-audit-discovery`. Node 22.19.0, Vitest 3.2.7 and Vite 7.3.8. Existing installation. Results below supersede historical runs for this checkout.

| Command | Exit | Observed result |
|---|---|---|
| `npm run typecheck` | 0 | TypeScript completed without diagnostics. |
| `npm run lint` | 0 | ESLint passed for client, server and shared. Root MJS files are outside this script. |
| `npm test` | 1 | 7 unit tests passed in 49 ms. One integration suite failed in setup, 25 tests skipped. MongoDB connection returned `EPERM 127.0.0.1:27017` at connect in server/db.ts. |
| `npm run test:e2e` | 1 | Build passed. qa.mjs seed subprocess exited 1 when tsx could not listen on its temporary IPC pipe (`EPERM`). No QA server, Chrome journey or new captures. |
| `npm run build` | 0 | Client and server built. Vite warned about ignored dependency directives, removed annotation comments and a chunk over 500 kB (initial client JS 1,000.29 kB, 304.61 kB gzip). |

Initially Mongo setup skipped all 32 tests. Retries with expanded local permissions still failed during setup. Seven existing database-independent cases moved unchanged to server/unit.test.ts (T04, T05, T10, T12, T13, aliases/cities/pay and local/business dates). The remaining 25 stay in server/workflow.test.ts. All five commands ran again after separation. The table reports that final run. No assertion failed, but integration and E2E remain unverified. Retry both test commands where loopback MongoDB, local IPC and Chrome are available. No live provider, credentials, clean install or load check was exercised.

Vitest passes an explicit random opportunityos_test_ database to connect. QA generates a separate UUID-based name and overrides MONGO_URI for seed and server on port 4104. Both check database identity before dropping it. QA seed runs before its cleanup block, so a future partially successful seed could leave a disposable database. This run failed before seed execution. No existing database was seeded, reset or modified.

browser.mjs now prints and uses a fresh `.data/screenshots-<UTC timestamp>-<random suffix>/` for all four viewport files. mkdtempSync ensures concurrent runs get distinct directories. Existing home1440, home1280, home768 and home390 PNGs retained their original sizes (172342, 168883, 91042 and 73725 bytes). Path isolation was inspected statically. See [Stage 0 findings](IMPLEMENTATION_STATUS.md) for current coverage.

## Historical verification before Stage 0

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
