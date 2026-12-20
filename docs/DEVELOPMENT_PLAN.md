# Development plan

**Implementation update** · Stages 1–5 and 7 have local implementations. Stage 6 remains partial: the app is restricted to local single-candidate use and does not implement authentication or owner-scoped records. See the [current stage status](IMPLEMENTATION_STATUS.md) and [verification record](TESTING.md); the plan below is the original roadmap.

[Baseline](TESTING.md) · [Gap register](IMPLEMENTATION_STATUS.md) · [Roadmap](FUTURE_ROADMAP.md)

## Original Stage 0 handoff (historical)

Static audit and baseline recording are complete. Release verification is blocked. Restore loopback MongoDB and tsx IPC access in a permitted test environment and rerun `npm test` and `npm run test:e2e`. Expect all 32 current cases to execute and Chrome to complete four widths, the workflow and intentional outage recovery. Check for a new isolated capture directory and unchanged earlier captures. Run T18 separately in a clean checkout. Preserve both failed and successful evidence. Keep the working database out of every test.

## Stage 1 · Discovery

Depends on the Stage 0 handoff. Keep each provider disabled until permitted access, request limits, cost and retention are established from its official documentation. Keep manual fallback available.

1. Add stubbed contracts in server/discovery.test.ts and disposable Mongo cases in server/workflow.test.ts before implementation. Cover malformed and oversized pages, redirects, pagination, missing credentials, throttling, concurrent schedules, cancellation, lost leases and replay.
2. Extract Greenhouse and simulations into server/providers.ts. Add independent Lever and Ashby mapping and optional server-only Brave query support. Limit host, token, bytes, runtime and pages. Never fetch linked social pages. Discard results without retention permission. Store no key in responses or logs.
3. Add optional observations, checkpoints and usage indexes in server/db.ts. Update server/jobs.ts and shared/domain.ts. Replay twice with zero duplicate jobs, preserve two roles sharing a requisition and two board IDs, send conflicting identity to review, preserve application links, scores and overrides. Separate publication, discovery and verification times.
4. In server/worker.ts and server/app.ts require opt-in, reserve quota once, enforce cooldowns and validate lease ownership before publishing outcomes. A partial, cancelled, failed or search-only omission cannot advance a complete snapshot or close a job. Test repeated complete board absence and active evidence elsewhere.
5. In client/discover.tsx, ui.tsx, overview.tsx and style.css distinguish simulation, pending review and live results. Show remaining quota, last complete scan, failures, retry and schedule controls. Require explicit confirmation before conversion. Exercise keyboard, mobile and recovery in browser.mjs and qa.mjs.
6. Run all five baseline commands. Record live checks separately from fixtures, refresh API, architecture, developer, demo, testing and status docs and add database and integration notes. Disable schedules, drain work and revert code while retaining compatible fields if validation fails.

## Later stages

| Stage and dependency | Acceptance checks | Privacy boundary | Rollback |
|---|---|---|---|
| 2 · Fit and company evidence after stable identity | Recheck T04–06, compare branch and joining conflicts, show dated evidence and missing facts, verify two jobs share company history. Optional AI must abstain without support. | Use only approved facts. Keep resumes local and external processing off by default. | Disable enrichment and restore deterministic scoring and templates. Preserve evidence. |
| 3 · Contacts after company and destination verification | T10 and T22 plus wrong employer, unknown address, opt-out, provider outage and designated inbox precedence. | Store professional data with reason, source, consent and deletion controls. No guesses or personal harvesting. | Disable lookups and revoke provider access. Preserve suppression decisions and manual channels. |
| 4 · Mail after contact controls and local draft review | T09–11 and T14–16 plus duplicate threads, confirmed transitions, revoked access, one approval per external action and cooldowns. | Minimize OAuth scopes and excerpts, keep tokens server-side, separate draft from send. | Disable sync and delivery, revoke tokens and reconcile existing external IDs before retry. Keep paste and local draft paths. |
| 5 · Calendar, analytics and controls after reliable events | T12–14 and T17, timezone boundaries, ambiguous dates, reminders, date ranges, zero denominators, export/delete and keyboard checks. | Export only approved deadlines and selected fields. Avoid private mail in calendar files. | Turn off exports and restore previous views using retained UTC events and histories. |
| 6 · Shared access after privacy controls and migration rehearsal | Test cross-owner reads, writes, jobs, exports and revoked mentor grants with synthetic tenants. Verify backup restoration and owner indexes before exposure. | Deny by default, scope every query and worker, keep deployment local until isolation passes. | Disable shared ingress and workers. Restore validated isolated snapshot without combining owners. |
| 7 · Optional tools after relevant permissions and stable core | Validate opt-in, dedupe, quiet periods, unsupported connectors, manual form review and measured pagination under load. | Minimize alert content, require per-feature consent and prohibit automatic submission. | Disable flags and schedules individually, revoke grants and retain original records. |

For each stage record changed files, test counts, warnings, data effects, credential requirements, unverified paths and the next gate. Never use a successful build as evidence of a working integration.
