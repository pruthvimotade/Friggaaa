# OpportunityOS

Discover smarter. Apply strategically. Never miss an opportunity.

A local, single-candidate MERN workspace for Pruthviraj Avinash Motade’s Frigga Cloud Labs internship assessment.

A recruiter’s post, a formal job listing and a later assessment email might all describe one application. OpportunityOS keeps the evidence together. Review the vacancy, see why it fits, prepare a draft and turn a confirmed deadline into a calendar task.

![Fictional seeded workspace in Chrome](docs/overview.png)

## Run locally

Use Node 22.19, npm 11, local MongoDB 8 and a current Chrome installation for browser tests. Run commands from the repository root. No provider credentials are needed.

```sh
npm ci
# Optional if you want to customize defaults and have no existing .env
cp -n .env.example .env
```

If MongoDB already listens on 127.0.0.1 port 27017, use that instance. Otherwise run this in another terminal with a compatible mongod executable on PATH.

```sh
mkdir -p .data/db
mongod --dbpath "$PWD/.data/db" --bind_ip 127.0.0.1
```

On the original Apple Silicon development machine, the existing Intel binary failed. A project-local executable was extracted from [MongoDB 8.0.12 for macOS arm64](https://fastdl.mongodb.org/osx/mongodb-macos-arm64-8.0.12.tgz). On that machine use `.data/bin/mongod` in place of `mongod`. This binary and its storage stay outside Git.

```sh
npm run seed
npm run dev
```

Open [the workspace](http://127.0.0.1:5174) and check [readiness](http://127.0.0.1:4100/api/health). Vite forwards /api to Express. Stop development with Ctrl+C before starting production on the same port.

| Setting | Default | Use |
|---|---|---|
| MONGO_URI | mongodb://127.0.0.1:27017/opportunityos | Local only. Database name must start with opportunityos |
| PORT | 4100 | Express port. Keep 4100 for the Vite proxy |

The seed inserts a fictional dataset with 24 roles, 12 companies, 12 synthetic inboxes as contacts, nine tracked applications, two local drafts, one message, six tasks and a simulated failure. It uses a demonstration profile based on the supplied candidate facts. Repeat seeding preserves the original dates. Skip seeding for a blank workspace or use `MONGO_URI=mongodb://127.0.0.1:27017/opportunityos_empty npm run dev`.

For a disposable demo only, set MONGO_URI in .env to `mongodb://127.0.0.1:27017/opportunityos_demo`. Stop the app before `npm run reset:demo -- --confirm-demo`. This deletes **all** workspace records in that dedicated database. Reseed for fresh dates. Never store private work there.

## What to try

- Open **Profile → Resume versions**. Import a text PDF or paste text, review it, attach GitHub evidence and save. Select a job and analyze that version. Editing creates a new snapshot. See [optional local AI](docs/INTEGRATIONS.md).

- [Four-minute demonstration](docs/DEMO.md) including a two-role post and a timezone-aware assessment.
- Save search links, map CSV columns, enter a vacancy manually or configure a permitted Greenhouse, Lever or Ashby board under Settings. See [provider setup](docs/INTEGRATIONS.md) for identifiers, limits and the optional, disabled-by-default Brave index. The fixture and failure sources are simulations.
- Inspect six scoring components, failed cutoffs, unknown facts, source links and possible duplicates. Edit Profile to recalculate.
- Manage company notes, professional contacts, draft versions and Kanban stages. No action sends mail.
- [Connect Gmail optionally](docs/INTEGRATIONS.md) in Inbox to review selected recruitment messages. Export an approved draft from Outreach only after checking the saved text, sender and recipient.
- Review pasted recruitment messages, choose an application, confirm or correct the time and check the agenda. Use Calendar for ranked daily priorities and download confirmed task deadlines as `.ics` events. Export tasks and opportunities as JSON in Settings.

## Engineering

React, Vite, Tailwind, TypeScript, React Router, React Hook Form, TanStack Query, Lucide and Recharts power the client. Express 5 hosts JSON endpoints and a MongoDB-backed worker in one Node process. Mongoose persists relationships by unique record key. Zod validates inputs, Luxon handles dates, Papa Parse reads CSV and Cheerio processes the local fixture and Greenhouse HTML.

| Path | Responsibility |
|---|---|
| client/ | App shell, forms, dashboard and feature views |
| shared/domain.ts | Validation, normalization and fit scoring |
| server/ | Routes, Mongoose models, parsing, import, scans and seed |
| server/workflow.test.ts | Vitest and Supertest with isolated MongoDB |
| qa.mjs and browser.mjs | Production Chrome walkthrough |
| docs/ | [Architecture](docs/ARCHITECTURE.md), [API](docs/API.md), [tests](docs/TESTING.md), [interview guide](docs/DEVELOPER_GUIDE.md) |

Start with `GET /api/dashboard`. The browser reads one snapshot and sends changes to resource endpoints such as `POST /api/jobs` and `POST /api/applications`. The opportunity key joins company evidence, one application, drafts, inbox events and tasks.

```sh
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm start
```

Production serves the client and API on [port 4100](http://127.0.0.1:4100). Tests need local MongoDB on 27017. Browser QA reserves port 4104 and uses installed Chrome. The current working-tree suite has 101 passing tests and the Chrome journey passes; live-provider behavior remains separate. See [verification results](docs/TESTING.md) for current and historical results.

## Discovery and review

Use Settings to run or schedule a board, inspect request budgets and review failures. Discover keeps manual search available and requires opt-in for automation. Indexed links stay pending until review. A vacancy expires only after repeated complete absences across its observed boards. See [database compatibility](docs/DATABASE.md) and [implementation status](docs/IMPLEMENTATION_STATUS.md).

## Boundaries and next work

Use on a trusted machine only. No authentication, tenant isolation or encrypted application storage. Never publish the running service or commit private exports. Pasted job descriptions persist locally. Message analysis retains a short excerpt, metadata and extracted evidence after approval.

Email extraction is rule-based. Verify vague dates, multiple roles, eligibility and application channels. No social scraping, automatic application or external sending. Gmail access, local AI and contact providers are optional. Search links depend on the search engine. Live boards depend on network access and publisher permissions. The dashboard fetches the full local dataset with client-side pagination. Larger datasets need server-side filtering, incremental updates, indexed joins and separate workers. Add owner isolation and authentication before hosting.

Codex implemented and tested this version. Earlier CodeZero planning material is recorded separately in [the evidence log](docs/CODEZERO_EXPERIENCE.md). The employer’s 3–5 genuine extension activities still require supporting evidence.

**Author** · Pruthviraj Avinash Motade, final-year Computer Engineering student, VIT Pune.
