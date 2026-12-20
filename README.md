<div align="center">
 
# OpportunityOS
 
### A local-first MERN platform that runs the entire job search in one workspace
 
**Discover smarter. Apply strategically. Never miss a deadline.**
 
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React.js-20232A?logo=react)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Zod](https://img.shields.io/badge/Validation-Zod-3068b7)
![Tests](https://img.shields.io/badge/Tests-101_passing-brightgreen?logo=vitest&logoColor=white)
![Code0](https://img.shields.io/badge/AI_Tool-Code0_VS_Code_Extension-blueviolet)
![Status](https://img.shields.io/badge/Status-Functional_Prototype-orange)
 
*Submitted for the Frigga Cloud Labs Software Developer Intern technical assessment*
 
![OpportunityOS dashboard][img-overview]
 
</div>
 
---
 
## 📑 Table of Contents
 
1. [Assessment Requirements Map](#-assessment-requirements-map)
2. [Project Description](#-project-description)
3. [Core User Workflows](#-core-user-workflows)
4. [Product Tour (Screenshots)](#-product-tour-screenshots)
5. [Features and Functionality](#-features-and-functionality)
6. [Technologies Used](#-technologies-used)
7. [Application Architecture](#-application-architecture)
8. [Validation and Error Handling](#-validation-and-error-handling)
9. [Setup, Installation and Running](#-setup-installation-and-running)
10. [Testing and Debugging](#-testing-and-debugging)
11. [AI Development Experience with Code0](#-ai-development-experience-with-code0)
12. [Understanding the Implementation](#-understanding-the-implementation)
13. [Known Limitations](#-known-limitations)
14. [Roadmap](#-roadmap)
15. [Evaluation Criteria Map](#-evaluation-criteria-map)
16. [Author](#-author)
 
---
 
## ✅ Assessment Requirements Map
 
Every item requested in the assessment brief, and where to find it:
 
| Required item | Where it is covered |
|---|---|
| Project name and description | [Project Description](#-project-description) |
| Practical problem identified | [The Problem](#the-problem) |
| Core features and user workflows | [Core User Workflows](#-core-user-workflows), [Features](#-features-and-functionality) |
| React.js frontend | [Technologies](#-technologies-used), [Architecture](#-application-architecture) |
| Node.js + Express.js backend APIs | [Architecture](#-application-architecture) |
| MongoDB integration | [Architecture](#-application-architecture) |
| Validations and error handling | [Validation and Error Handling](#-validation-and-error-handling) |
| Structured, maintainable architecture | [Architecture](#-application-architecture), [Repository Structure](#repository-structure) |
| Testing of major workflows, bug fixing | [Testing and Debugging](#-testing-and-debugging) |
| Documented known limitations | [Known Limitations](#-known-limitations) |
| Setup, installation and run instructions | [Setup](#-setup-installation-and-running) |
| Screenshots | [Product Tour](#-product-tour-screenshots) |
| Code0 usage, **5 specific tasks** with help / independent verification / outcome | [AI Development Experience](#-ai-development-experience-with-code0) |
| Evidence of independent understanding | [Understanding the Implementation](#-understanding-the-implementation) |
 
---
 
## 📌 Project Description
 
**OpportunityOS** is a full-stack **MERN** application that turns the fragmented job search into one organized, data-driven workflow:
 
> **Discover → Match → Apply → Communicate → Schedule → Analyze**
 
It is not another job board. It is a **personal career operating system** that finds opportunities, explains how well each one fits the candidate, tracks every application, drafts recruiter outreach for human review, converts deadlines into calendar events, and shows analytics on what is working.
 
| At a glance | |
|---|---|
| **101** automated tests passing | **7** test files |
| **8** staged development phases | **3** recruitment-platform adapters (Greenhouse, Lever, Ashby) |
| **10** workspace modules | **0** automatic email sends or application submissions |
 
### The Problem
 
| Pain point | Cost to the candidate |
|---|---|
| Jobs scattered across portals and career pages | Hours of repeated searching |
| Duplicate, stale and expired listings | Wasted applications |
| No quick way to judge fit | Applying blindly or skipping good roles |
| Manual resume and job-description analysis | Slow, inconsistent tailoring |
| Recruiter replies buried in email | Missed interviews and assessments |
| Spreadsheet tracking | No reminders, no analytics |
 
This hits **students, fresh graduates and early-career applicants** hardest, because they apply to many companies in parallel.
 
### The Solution
 
```mermaid
flowchart TD
    A[Job Discovery Sources] --> B[Discovery Engine]
    B --> C[Normalization and Deduplication]
    C --> D[Opportunity Database]
    E[Candidate Profile and Resume] --> F[Matching and Intelligence]
    D --> F
    F --> G[Ranked Opportunities]
    G --> H[Candidate Review]
    H --> I[Application Management]
    I --> J[Recruitment Communication]
    J --> K[Interview and Deadline Tracking]
    K --> L[Analytics and Recommendations]
    L --> F
```
 
Design principles: **intelligent discovery**, **personalized intelligence**, **human-controlled automation** (the system assists, the candidate decides) and **continuous improvement** through analytics.
 
---
 
## 🔄 Core User Workflows
 
1. **Find** — run discovery across configured sources; results are normalized, deduplicated and scored against the candidate's profile.
2. **Evaluate** — open an opportunity, read its fit score and eligibility explanation, check missing skills.
3. **Apply and track** — add the opportunity to the Kanban pipeline and move it through Applied → Screening → Assessment → Interview → Offer.
4. **Reach out** — generate an outreach draft, review it, approve it. Nothing is ever sent automatically.
5. **Handle recruiter email** — paste or sync a message, analyze it, confirm the detected assessment or interview, and get a calendar task.
6. **Stay on schedule** — see daily priorities and overdue items, export any task as `.ics`.
7. **Improve** — use analytics (funnel, reply rate, interview conversion, most-missing skills) to adjust strategy.
 
---
 
## 🖼 Product Tour (Screenshots)
 
> All screenshots use seeded **demo data** with fictional companies (Tide Logic, Polar Systems, Orbit Labs and others). No real recruiter data is shown.
 
### 1. Overview dashboard
Today's priorities, ranked top matches with fit and eligibility, application pipeline, recent activity and source health.
 
![Overview dashboard][img-overview]
 
<details>
<summary><b>Dashboard detail: recent activity and source health</b></summary>
 
![Overview, scrolled][img-overview-activity]
 
</details>
 
### 2. Opportunities
Filter by role, skill, company, eligibility, minimum fit %, location, source, employment type, work mode, minimum years of experience, date and minimum INR compensation.
 
![Opportunities][img-opportunities]
 
### 3. Companies and Contacts
Company records with opportunity counts, and recruiter contacts that carry **provenance** ("Published in source").
 
| Companies | Contacts |
|---|---|
| ![Companies][img-companies] | ![Contacts][img-contacts] |
 
### 4. Application pipeline
A Kanban board across Applied, Screening, Assessment, Interview and Offer. Discovery scans never overwrite your progress.
 
![Applications][img-applications]
 
### 5. Outreach (human-reviewed)
Every message moves **Drafted → Approved**. Nothing is sent automatically.
 
![Outreach][img-outreach]
 
### 6. Inbox
Paste or sync a recruitment email, analyze it and confirm the extracted event. Only a short excerpt and the event details are stored, and application stages stay unchanged until the candidate decides.
 
![Inbox][img-inbox]
 
### 7. Calendar
Today's priorities, a month view with activity markers, a filterable agenda and one-click **`.ics` export**.
 
![Calendar][img-calendar]
 
### 8. Analytics
Weekly application volume, pipeline distribution, funnel milestones, outreach reply metrics, most frequently missing skills and source breakdown.
 
![Analytics][img-analytics]
 
### 9. Additional view
 
![Additional workspace view][img-extra]
 
---
 
## ✨ Features and Functionality
 
### 🔎 Automated job discovery
- Adapters for **Greenhouse, Lever and Ashby**; optional **Brave Search** integration.
- Configurable sources, scheduled searches and per-provider **request budgets**.
- Normalization, **source provenance** and **duplicate detection**.
- **Bounded retries**, failure recovery, freshness tracking and expired-vacancy detection.
- Incomplete scans are distinguished from successful ones, so a provider outage never marks live jobs as expired.
 
### 🧠 Resume and career intelligence
- Resume and profile management.
- **Fit score** plus **eligibility explanation** (Eligible / Needs review) for each opportunity.
- **Skill-gap identification**, aggregated in Analytics as "Missing skills".
- Resume improvement and interview-preparation assistance.
- Configurable AI providers, with useful local behaviour when none is configured.
 
### 🏢 Company and recruiter intelligence
- Company research workflows and recruiter contact management.
- Contact provenance, duplicate prevention and **suppression controls**.
- External data is treated as supporting evidence, not guaranteed truth.
 
### 📋 Application lifecycle management
- Kanban pipeline, notes, stage history and upcoming actions.
- Candidate decisions are **preserved across repeated discovery scans**.
 
### ✉️ Gmail and recruitment communication
- Optional Google OAuth and Gmail integration, or manual paste when disconnected.
- Detects interviews and assessments and suggests status changes.
- Personalized outreach drafts, **candidate-reviewed Gmail draft creation**, duplicate-draft prevention.
- The system creates reviewed drafts; it does **not** automatically send email or submit applications.
 
### 📅 Calendar and productivity
- Daily priority ranking, overdue highlighting and follow-up organization.
- Standards-based iCalendar (`.ics`) export.
 
### 📊 Analytics
- Applications per week, pipeline split and funnel milestones.
- Outreach reply rate and interview conversion.
- Missing-skill frequency to guide what to learn next.
 
### Why it is different
 
| Capability | Job portal | Spreadsheet | **OpportunityOS** |
|---|:---:|:---:|:---:|
| Multi-source discovery | Limited | Manual | ✅ |
| Duplicate detection | Varies | Manual | ✅ |
| Fit scoring with explanation | Varies | ❌ | ✅ |
| Skill-gap analysis | Limited | ❌ | ✅ |
| Recruiter email workflow | Limited | ❌ | ✅ |
| Deadlines and `.ics` export | Limited | Manual | ✅ |
| Analytics | Limited | Manual | ✅ |
| Human-approved automation | Varies | n/a | ✅ Core principle |
| Local-first, user owns data | Rare | Possible | ✅ |
 
---
 
## 🧰 Technologies Used
 
| Layer | Technology |
|---|---|
| **M**ongoDB | Persistent storage for opportunities, applications, contacts, tasks and scan history |
| **E**xpress.js | REST API layer |
| **R**eact.js | Frontend UI (with TypeScript and Vite) |
| **N**ode.js | Runtime, services and background workers |
| Language | TypeScript across frontend, backend and shared domain types |
| Validation | Zod |
| Testing | Vitest and automated browser E2E |
| Integrations | Greenhouse, Lever, Ashby, Brave Search (optional), Google OAuth and Gmail API (optional) |
| Interoperability | iCalendar (`.ics`) |
| Tooling | Git, GitHub, ESLint, **Code0 VS Code extension** |
 
---
 
## 🏗 Application Architecture
 
```mermaid
flowchart TB
    U[Candidate] --> UI[React and TypeScript Frontend]
    UI --> API[Node.js and Express REST API]
 
    API --> DISC[Discovery Services]
    API --> AI[Career Intelligence]
    API --> APP[Application Management]
    API --> MAIL[Recruitment Communication]
    API --> CAL[Calendar and Productivity]
    API --> ANA[Analytics]
 
    DISC --> WORK[Background Workers]
    WORK --> ATS[Greenhouse / Lever / Ashby Adapters]
    MAIL --> GOOGLE[Google OAuth and Gmail]
    AI --> PROVIDER[Optional AI Providers]
 
    DISC --> DB[(MongoDB)]
    AI --> DB
    APP --> DB
    MAIL --> DB
    CAL --> DB
    ANA --> DB
```
 
**Architectural decisions**
 
- **Layered, modular services** separate presentation, application logic, domain models, integrations and persistence.
- **Shared TypeScript domain definitions** keep the client and server contract consistent.
- **Provider abstraction** lets any external service be swapped, disabled or faked in tests.
- **Background workers** run discovery outside the request cycle, with lease ownership.
- **Local-first** operation so the app works without paid or live third-party services.
 
### Repository structure
 
```text
Friggaaa/
├── client/            React + TypeScript frontend
├── server/            Express API, services and background workers
├── shared/            Shared domain types and logic
├── docs/              Architecture, API, database, testing, roadmap
├── browser.mjs        Browser verification
├── qa.mjs             Quality assurance workflows
├── .env.example       Environment template
├── SETUP_CHECK.md     Setup and verification notes
└── package.json
```
 
### Further documentation
 
| Document | Purpose |
|---|---|
| `docs/ARCHITECTURE.md` | System architecture |
| `docs/API.md` | REST API reference |
| `docs/DATABASE.md` | Data models |
| `docs/INTEGRATIONS.md` | Provider configuration |
| `docs/TESTING.md` | Testing strategy |
| `docs/DEVELOPER_GUIDE.md` | Development instructions |
| `docs/IMPLEMENTATION_STATUS.md` | Progress tracking |
| `docs/DEVELOPMENT_PLAN.md` | Engineering roadmap |
| `docs/FUTURE_ROADMAP.md` | Future work |
| `docs/DEMO.md` | Demo walkthrough |
 
---
 
## 🛡 Validation and Error Handling
 
| Concern | How it is handled |
|---|---|
| Invalid input | **Zod** schemas validate data at the API boundary |
| Provider failure or timeout | **Bounded retries**, request budgets, and classification of scans as complete or incomplete |
| False expiry of jobs | A vacancy expires only after repeated *successful* absences |
| Concurrent workers | Lease ownership, cancellation checks and stale-worker protection |
| Missing credentials | Explicit **disconnected** states (for example Gmail falls back to paste-an-email) |
| Duplicate records | Deduplication for vacancies, contacts and outreach drafts |
| Unsafe automation | Candidate-reviewed drafts, explicit confirmations, contact suppression, no auto-send |
| Data overwrite | Candidate decisions survive repeated discovery scans |
| Privacy | Only a short excerpt and event details of imported emails are stored |
 
Simulated service failures are part of the test and E2E suites, so recovery behaviour is verified, not assumed.
 
---
 
## 🚀 Setup, Installation and Running
 
**Prerequisites:** Node.js and npm, Git, and a running **MongoDB** instance. Provider credentials are optional.
 
```bash
# 1. Clone
git clone https://github.com/pruthvimotade/Friggaaa.git
cd Friggaaa
 
# 2. If the expanded implementation has not yet been merged into main:
# git checkout code0/opportunityos-audit-discovery
 
# 3. Install dependencies
npm install
 
# 4. Configure environment
cp .env.example .env
#    set the MongoDB connection string; keep external integrations disabled
#    until you have valid credentials
 
# 5. Start MongoDB, then run the app
npm run dev
```
 
Open the local URL printed in the terminal (the screenshots use `http://127.0.0.1:5174`).
 
**Run the verification suite**
 
```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm test            # Vitest (101 tests)
npm run build       # Production build
npm run test:e2e    # Browser end-to-end
```
 
See `SETUP_CHECK.md` and `docs/TESTING.md` for environment-specific notes.
 
---
 
## 🧪 Testing and Debugging
 
### Latest reported verification (Code0)
 
| Check | Result |
|---|---|
| TypeScript type checking | ✅ Passed |
| ESLint | ✅ Passed |
| Automated tests | ✅ **101 passed** across 7 files |
| Production build | ✅ Passed (with warnings) |
| Browser E2E | ✅ Passed |
| Responsive verification | ✅ 4 viewport widths |
| Discovery replay | ✅ Passed |
| Failure recovery (simulated outages) | ✅ Passed |
| `.ics` calendar download | ✅ Passed |
 
The E2E run covers the main workflow, recovery behaviour, repeated discovery operations and the `.ics` download.
 
```mermaid
xychart-beta
    title "Automated Test Growth"
    x-axis ["Initial baseline", "Stage 1", "Latest"]
    y-axis "Tests" 0 --> 110
    bar [55, 70, 101]
```
 
### Bugs found and fixed
 
The first expanded regression suite had **55 tests: 46 passing, 9 failing**. Those nine failures were treated as defects to fix:
 
| Area | Defect class |
|---|---|
| Provider compatibility | Adapter behaviour that did not match provider responses |
| Duplicate handling | Duplicate or wrongly merged vacancies |
| Stale-worker protection | Outdated workers publishing results |
| Vacancy expiration | Live jobs marked expired after incomplete scans |
| Scheduled search | Scheduling behaviour that did not match requirements |
 
After fixes the suite reached **70 passing**, then **101 passing** as later stages added coverage.
 
### Environment and build issues debugged
 
An incompatible local Git executable, Git branch initialization problems, MongoDB access restrictions inside the AI agent's sandbox, TypeScript compilation errors and missing imports.
 
### What testing does *not* cover
 
External integrations are verified with fixtures and local workflows. Live third-party verification needs real credentials (see [Known Limitations](#-known-limitations)).
 
---
 
## 🤖 AI Development Experience with Code0
 
I used the **Code0 VS Code extension** (also referred to in my commit history as *CodeZero*) as a structured engineering assistant for repository analysis, planning, multi-file implementation, testing, debugging and documentation, rather than for isolated snippets.
 
### Working method
 
```mermaid
flowchart LR
    A[Developer Requirements] --> B[Code0 Repository Analysis]
    B --> C[Staged Implementation Plan]
    C --> D[Code Generation and Refactoring]
    D --> E[Automated Verification]
    E --> F{Checks Passed?}
    F -->|No| G[Debug and Correct]
    G --> D
    F -->|Yes| H[Developer Review]
    H --> I[Git Commit]
    I --> J[Documentation]
```
 
| Stage | Objective | Status |
|---|---|---|
| 0 | Repository audit and baseline | ✅ Complete |
| 1 | Automated opportunity discovery | ✅ Implemented |
| 2 | AI and resume intelligence | ✅ Implemented |
| 3 | Company and recruiter intelligence | ✅ Implemented |
| 4 | Gmail and reviewed outreach | ✅ Implemented |
| 5 | Calendar and productivity | ✅ Implemented |
| 6 | Authentication and production readiness | 🟡 Partial |
| 7 | Advanced intelligence and analytics | ✅ Implemented |
 
### Five documented Code0 tasks
 
#### Task 1 — Repository understanding and requirements audit (Stage 0)
 
| | |
|---|---|
| **What I asked Code0** | Analyze the existing repository and compare the implementation against the Software Requirements Specification. |
| **How it helped** | It mapped the architecture, frontend and backend modules, database models and existing tests, identified incomplete requirements, and proposed a staged roadmap. |
| **What I independently verified** | I defined the requirements and stage priorities, reviewed the reported audit findings, and ran the baseline tests locally. |
| **Outcome** | An eight-stage development plan and a measurable baseline (55 tests: 46 passing, 9 failing). |
 
#### Task 2 — Test-driven hardening of automated discovery (Stage 1)
 
| | |
|---|---|
| **What I asked Code0** | Write regression tests first, then fix the discovery engine until they pass. |
| **How it helped** | It produced tests covering provider compatibility, deduplication, stale-worker protection, vacancy expiry and scheduled search, then implemented the fixes: complete-vs-incomplete scans, lease-based worker ownership, bounded retries and duplicate handling. |
| **What I independently verified** | I ran the suite in my own terminal, observed the nine initial failures, and confirmed that all 70 tests passed after the Stage 1 fixes. |
| **Outcome** | 9 failures resolved and **70 tests passing** after Stage 1. |
 
#### Task 3 — Multi-file full-stack feature implementation (Stages 2–5 and 7)
 
| | |
|---|---|
| **What I asked Code0** | Implement resume intelligence, company and recruiter management, Gmail-based reviewed outreach, calendar features and analytics. |
| **How it helped** | It coordinated changes across frontend components, Express endpoints, adapters, background workers, MongoDB models, shared TypeScript types, tests and configuration in one pass. |
| **What I independently verified** | I reviewed the reported implementation progress and set the requirement for human-controlled external actions. Code0 reported the final type-check, lint, test and browser verification results. |
| **Outcome** | The workspace modules described in the product tour, with the suite growing to **101 passing tests**. |
 
#### Task 4 — Debugging and environment recovery
 
| | |
|---|---|
| **What I asked Code0** | Diagnose and fix TypeScript compilation errors and missing imports, and work around environment problems. |
| **How it helped** | It traced compilation failures across files and repaired imports. It also hit limits: an incompatible Git executable, branch initialization trouble, and no access to the local MongoDB from inside its sandbox. |
| **What I independently verified** | Where the agent could not reach MongoDB I ran the tests manually in my local environment instead of accepting unverified results, and I handled Git branching and publication myself. |
| **Outcome** | Local test verification and subsequent successful type-check, lint and test results reported by Code0. |
 
#### Task 5 — Documentation and end-to-end verification
 
| | |
|---|---|
| **What I asked Code0** | Produce technical documentation and support the verification workflow (browser E2E, replay and failure-recovery checks). |
| **How it helped** | It drafted the ten-document `docs/` set and helped structure the browser verification covering the main workflow, repeated discovery, simulated failures, responsive layouts and `.ics` download. |
| **What I independently verified** | I reviewed the reported verification outcomes and documented the remaining limitations. The final E2E run was reported by Code0; independent reproduction of that run is not claimed here. |
| **Outcome** | Passing E2E checks at 4 viewport widths and a documentation set a new contributor can follow. |
 
### Provider continuity
 
I used Codex-backed and GitHub Copilot-backed workflows through Code0. When one provider reached its usage allowance, development continued on another without rebuilding anything, because the repository, Git history, implementation notes and staged plan carried all the context.
 
### Division of responsibility
 
**Me:** product vision, requirements, architectural constraints, reviewing reported progress, local Stage 1 verification, Git branches and publication, deciding what to build next.
**Code0:** repository analysis, implementation, debugging help, test writing and documentation.
 
---
 
## 🧠 Understanding the Implementation
 
Key implementation decisions and their rationale:
 
| Question | Answer |
|---|---|
| **Why a separate "incomplete scan" state?** | A timeout or partial response looks identical to "the job disappeared". Treating it as a successful scan would expire live vacancies. Only repeated *complete* scans that miss a vacancy expire it. |
| **Why worker leases?** | Two workers handling one discovery run can write inconsistent data. A lease gives one owner, cancellation checks stop superseded workers, and stale workers cannot publish old results. |
| **How is deduplication safe?** | It combines source identity, requisition information and vacancy characteristics, so the same job from two sources merges but two similar roles stay separate, and candidate decisions are never lost. |
| **Why provider abstraction?** | External APIs need credentials and have quotas. An interface lets the app run, and be tested, with fixtures and degrade to a disconnected state. |
| **Why human review of outreach?** | Autonomous recruiter messaging risks privacy problems and wrong messages. Drafts need explicit approval, with suppression lists and duplicate-draft prevention. |
| **Why Zod?** | One schema validates untrusted input at the API boundary and gives typed data to the rest of the code. |
| **Why TypeScript shared types?** | Client and server use one domain model, so contract mismatches fail at compile time. |
 
---
 
## ⚠️ Known Limitations
 
1. **Authentication and multi-user isolation are incomplete.** The app is for **local, loopback-only** use and must not be exposed publicly until these are built and independently reviewed.
2. **Live integrations are unverified.** Greenhouse, Lever, Ashby, Brave Search and Gmail were verified with fixtures and local workflows; live checks need credentials.
3. **Demo data.** Screenshots use seeded sample companies and contacts.
4. **Production build warnings** (such as bundle size) remain.
5. **No formal user study.** Improvements in job-search outcomes or time saved have not been measured.
6. **Calendar sync is one-way** (`.ics` export only).
7. **Minor UI polish items** are pending, such as pluralization in some analytics labels.
 
---
 
## 🗺 Roadmap
 
- [ ] Complete authentication and per-account data isolation
- [ ] Secure multi-user deployment
- [ ] More authorized discovery sources and live provider verification
- [ ] Stronger resume-to-job matching and evaluation of recommendation quality
- [ ] Two-way calendar sync
- [ ] Bundle and performance optimization
- [ ] Accessibility audit and user-experience study
- [ ] Production monitoring
 
---
 
## 🧾 Evaluation Criteria Map
 
| Criterion (weight) | Evidence in this repository |
|---|---|
| **Technical skills and implementation (25%)** | Full MERN stack in TypeScript, background workers, three provider adapters, deduplication and lease-based concurrency |
| **Code quality and maintainability (20%)** | Modular services, shared types, Zod validation, ESLint and type-check passing, ten documents in `docs/` |
| **Problem-solving (15%)** | Design decisions with reasoning in [Understanding the Implementation](#-understanding-the-implementation), plus the [bugs found and fixed](#bugs-found-and-fixed) |
| **AI tool usage (15%)** | [Five documented Code0 tasks](#five-documented-code0-tasks), each with independent verification and outcome |
| **Functionality and testing (10%)** | 101 tests, browser E2E, replay, failure recovery, 4 viewport widths |
| **GitHub repository and documentation (10%)** | This README, setup steps, [product tour](#-product-tour-screenshots), architecture diagrams, [limitations](#-known-limitations) |
| **Independent understanding (5%)** | [Design decisions explained](#-understanding-the-implementation) with their rationale |
 
---
 
## 👤 Author
 
**Pruthviraj Motade**
B.Tech Computer Engineering, Vishwakarma Institute of Technology, Pune
GitHub: [@pruthvimotade](https://github.com/pruthvimotade) · Repository: [Friggaaa](https://github.com/pruthvimotade/Friggaaa)
 
---
 
<div align="center">
 
**OpportunityOS: turning the job search from disconnected tasks into one intelligent workflow.**
 
</div>
 
<!-- Screenshot sources. To fix a wrong picture under a heading, swap the URLs here. -->
[img-overview]: https://github.com/user-attachments/assets/891265c7-2e54-42c2-b840-d414da88de9d
[img-opportunities]: https://github.com/user-attachments/assets/7dab8bed-8fc0-4ee0-a15e-7b608ce7ec80
[img-companies]: https://github.com/user-attachments/assets/9941ac83-36cd-494c-aede-954a32072a45
[img-contacts]: https://github.com/user-attachments/assets/17921c9b-5b8b-4d41-8cbd-47f1036e2331
[img-applications]: https://github.com/user-attachments/assets/f921d13a-c00a-4b05-ad4c-54ac94b179f3
[img-outreach]: https://github.com/user-attachments/assets/26e24040-e33e-4185-9e1b-b8d5e84c8d27
[img-inbox]: https://github.com/user-attachments/assets/5a534d84-564c-4ea4-a06d-ab68b90f4df0
[img-calendar]: https://github.com/user-attachments/assets/98c1142d-0d7b-45c1-90c4-0ba4873a2d20
[img-analytics]: https://github.com/user-attachments/assets/f3e2d473-2b35-4c98-a27e-dff8d299aa29
[img-overview-activity]: https://github.com/user-attachments/assets/1f3d7cef-ebd4-40dd-882e-559aa814a828
[img-extra]: https://github.com/user-attachments/assets/3c1aa1b2-3118-413e-a509-d432c4147dcc
 
