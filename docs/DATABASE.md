# Database changes

## Stage 4 · Gmail

Inbox keys for Gmail hash the account and message ID. A hashed thread reference supports later application matching. Confirmation keeps the existing excerpt, event evidence and optional task alongside provider and suggested changes. No complete mailbox, attachments or OAuth tokens are stored in MongoDB.

GmailExport uses a unique key per opportunity, recipient address and intent. Pending reservations are deliberately retained when the external result is uncertain. Inspect Gmail before manually reconciling a stuck reservation. Created records and the local draft retain the external ID. Local deletion does not delete a Google draft. Existing local data needs no migration.

## Stage 3 · Contacts

Contact.provenance holds the provider, company domain, source hostname or provider ID, optional confidence and retrieval and confirmation times. Contact.verification records the latest check, outcome, score and timestamp. Existing unique keys use company and normalized email or, for addressless roles, display name. Two people sharing an identical display name can require manual review. Duplicate imports preserve suppression. No migration required.

Provider previews stay in local process memory for at most ten minutes, capped at 250 candidates. A restart removes them. Usage counters share the existing atomic daily reservation and cooldown mechanism. Only run in the existing single-user local workspace.

## Stage 2

Resume snapshots store reviewed text, a name, project links and evidence, and timestamps. A unique content-derived key covers the complete reviewed input. Identical saves reuse the same record. A createdAt index supports newest-first browsing. Old profile links and draft references remain unchanged. No migration or PDF storage is required. Text is stored in the local database in plaintext. Remove sensitive details before saving. Deleting a version leaves other versions intact.

## Stage 1

All keys remain unique per model. Startup initializes the additive indexes in server/db.ts. No existing records need a reset, backfill or identifier rewrite. Use disposable test data for verification.

| Model | Stored additions and indexes |
|---|---|
| Opportunity | firstSeen, expiredAt, indexed boards array and observations keyed by a hash of the board. Each observation holds board, first and last observation, publication date, run and miss count. |
| Source | Last complete checkpoint and next-time index. Existing unprefixed board tokens still use Greenhouse. |
| Search | enabled, hours, next, last, error and checkpoint. Index on enabled and next. Legacy searches with no enabled flag remain manual. |
| Workflow | State and lease index for reclamation, source and updatedAt for history. A short Publishing phase fences finalization. |
| Suggestion | Canonical URL key, originating search, status, lastSeen and timestamps. Index on status and lastSeen. Confirmed and dismissed links stay out of the pending queue on replay. |
| Usage | Unique provider key with UTC day, request count and cooldown. Conditional increments reserve requests before HTTP. |

## Identity and lifecycle

Within an employer, a stable source and posting ID can survive a title correction. Conflicting requisitions and distinct IDs on one board stay separate. Matching across sources requires compatible evidence such as a shared canonical URL and role or a corroborated requisition, role and location. Ambiguity is flagged for review. Legacy records keep their original keys and application, draft and task links. Candidate favorites, notes, overrides and archive choices survive collection.

Only a successful complete board snapshot can add a miss. Each board records the last applied run key. Two complete absences across every observed board set expiredAt. A new sighting clears it. Partial rows may refresh positive evidence while leaving last-success and absence counts unchanged for unseen jobs. Index omissions have no effect. Expired records remain available under the Expired filter. Existing records without observations acquire board evidence on their next sighting.

MongoDB runs locally without requiring a replica set. Conditional updates protect individual documents. The whole scan is not a transaction. Cancellation is cooperative between pages and rows, and writes already made remain. Concurrent imports with different identities can require manual reconciliation. Check history and replay a complete scan after an interruption. To roll back, disable schedules, drain pending work, stop the worker and restore prior code. Keep added data. Avoid running an older worker against pending provider-prefixed runs.
