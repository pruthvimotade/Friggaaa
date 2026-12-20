# OpportunityOS roadmap

**Delivery update** · Stages 1–5 and 7 have local implementations. Stage 6 remains partial: authentication and owner-scoped records are not implemented, so shared hosting is not safe. See [current implementation status](IMPLEMENTATION_STATUS.md) and [verification](TESTING.md). The table below is the original SRS backlog, not the status of the approved Stage 1–7 work item.

[Stage 0 evidence](IMPLEMENTATION_STATUS.md) · [Execution gates](DEVELOPMENT_PLAN.md)

The working local path starts with a reviewed import or Greenhouse board, calculates fit, and supports manual applications, drafts and task confirmation. Search links send the candidate to a manual search. A simulated failure or HTML fixture demonstrates the workflow without establishing live coverage.

## Original SRS scope

| Order | Priority | Outcome | Remaining work |
|---|---|---|---|
| Before expansion | P0 | Trustworthy assessment evidence | Restore integration and browser verification, repeat clean setup, inspect demo data and document genuine CodeZero activities. |
| 1 | P0, conditional P0/P1 and P1 | Discover and verify openings | Resolve identity conflicts, prevent false success and closures, expose freshness and source counts. Add permitted Lever and Ashby feeds and optional index review when rights allow. Preserve manual import. |
| 2 | P0 then P1 | Explain fit and employer evidence | Complete eligibility, verified achievements and company history before optional summaries, compensation research and resume variants. |
| 3 | P0 then P1 | Select appropriate contacts | Verify source, role and permission, prioritize designated channels, suppress invalid recipients. Optional provider lookup requires authorization. |
| 4 | P0 then P1 | Review outreach and responses | Improve local drafts, cadence and inbox transitions first. Add consented Gmail drafts and selected-message sync separately. |
| 5 | P0 then P1 | Act on deadlines and outcomes | Finish privacy settings, dashboard filters, corrections, counts and accessible reminders. Add reviewed calendar export and optional project mapping. |
| 6 | P2 | Protect shared workspaces | Authentication, owner-scoped storage and explicit mentor grants before shared access. |
| 7 | P2 | Expand personal tools | Saved alerts, interview prep, learning plans, portfolio checks, reviewed form assistance, notifications, richer analytics and authorized feeds. |

Release priority takes precedence over stage numbering. Finish remaining P0 checks across stages before optional features. The exact grouping after discovery is a proposed sequence.

## Engineering additions to the SRS

- Keep each browser run in its own timestamped directory. Keep pure tests independent of MongoDB.
- Track source observations, lease ownership, complete snapshots and checkpoints. Require repeated complete absence across applicable sources or explicit closure before expiry. Keep current keys and manual decisions.
- Reserve request budgets atomically and apply shared provider cooldowns. Expose the reason a provider cannot run. Use a zero-spend default and disable any path requiring paid access.
- Rehearse rollback and local-to-owner migration using synthetic copies. Report measured performance before expanding dataset size.

No stage authorizes social-page crawling, session sharing, speculative contacts, unattended outreach, automatic applications or publishing private data. A connector without suitable access remains disabled.
