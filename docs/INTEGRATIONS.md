# Integration configuration

## Optional Google OAuth and Gmail

The local paste and draft paths work without Google. To connect, enable the Gmail API for your Google Cloud project, configure its consent screen and permitted test users, then create a web OAuth client. Register the exact callback used by your local app. Follow [Google's web server OAuth guide](https://developers.google.com/identity/protocols/oauth2/web-server).

- Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the private server environment.
- Set GOOGLE_REDIRECT_URI to http://127.0.0.1:4100/api/gmail/callback for the built app or http://127.0.0.1:5174/api/gmail/callback for Vite. Open that same origin after restarting. Never put the secret in client settings.
- In Inbox choose read-only access, or explicitly include draft creation. Google grants mailbox-wide gmail.readonly. The optional gmail.compose scope also permits sending at Google. OpportunityOS exposes only [draft creation](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.drafts/create). It has no sending endpoint.
- Check recruitment mail manually. Up to five matching inbox headers from the last 30 days appear. Select a message to load its body. Review the extracted information and application before confirming. Use paste for unsupported MIME, attachments or large messages. No background synchronization.
- To export, save a personalized local draft as Approved. Reopen it in Outreach, review the saved version and confirm the Gmail account and recipient. Unsaved edits and attachments are excluded. If the request outcome is uncertain, check Gmail manually. Duplicate reservations prevent automatic retries.
- Disconnect clears the browser session on this server. Access tokens stay in server memory only, expire within an hour and disappear on restart. No refresh token is requested. To revoke the underlying Google grant, remove access in your Google account. Confirmed local records remain.

Keep this single-user app on trusted loopback only. Browser connection cookies do not provide workspace authentication. Never publish callback logs or authorization codes.

## Company and recruiter intelligence

Start with the designated work channel. In Companies open a saved employer and verify its official domain before using search. A website hostname can suggest a domain offline. Manual contacts remain available without keys.

| Optional integration | Server environment | Actions |
|---|---|---|
| [Hunter](https://hunter.io/api-documentation/v2) | HUNTER_API_KEY and HUNTER_DAILY_LIMIT | Suggest domain, find hiring inboxes and recruiting professionals, verify a saved company work address |
| [Apollo People Search](https://docs.apollo.io/reference/people-api-search) | APOLLO_API_KEY and APOLLO_DAILY_LIMIT | Search recruiting roles by employer and optional region. No email lookup or enrichment |

Both default to disabled. Configure authorized credentials and a positive whole-number request allowance only if provider terms, retention and costs permit. Restart the server. Each provider is capped at 100 requests per UTC day or the configured lower value. Each approved attempt consumes one reservation, even on failure. These limits cannot guarantee free service. Provider throttling starts a cooldown. No automatic retries.

Authorize one request at a time. The server filters the first 20 results and offers up to five for review. Undisclosed locations remain unknown. Enter a reason and confirm one candidate. Saved results start unverified. Open a contact to check its address. Invalid and restricted outcomes suppress use. Accept-all and unknown are inconclusive. A positive check cannot guarantee delivery. No email is sent.

To disable either integration, set its limit to zero, remove the key from server configuration and restart. Previously confirmed records remain local.

## Resume analysis

Offline mode needs no credentials. It compares normalized terms, including aliases and a small set of related phrases. Concept coverage measures the share of distinct job terms present. It is sensitive to wording. The six-part profile score and hard eligibility rules are computed independently.

For optional semantic matching, set AI_PROVIDER to ollama and OLLAMA_MODEL and OLLAMA_EMBED_MODEL to installed chat and embedding model names. Restart the server and opt in on Profile. The local service at 127.0.0.1 port 11434 receives resume text and job fields for embeddings and rule outcomes for commentary. The similarity percentage is cosine similarity, not a hiring probability. If either request fails, offline analysis remains available. Use local models you trust. No model download is automated.

GitHub mapping uses candidate-supplied repository links and descriptions. No repository is fetched or independently verified.

## Discovery configuration

Manual post review, CSV, manual links and both simulations work without a search key. In Settings choose **Public job boards**. Enter only a board whose publisher permits this use. Board identifiers are case-sensitive. A zero interval selects manual scans. Positive values schedule every 1–720 hours. Use **Edit board schedule** to resume a paused source.

| Identifier | Behavior | Evidence and limits |
|---|---|---|
| `fixture`, `failure` | Local simulations | Static Cheerio listing or simulated failure. No outbound call. |
| `company` | [Greenhouse Job Board](https://docs.greenhouse.io/job-board.html) | Published jobs with content, posting ID and optional requisition. A mismatch with reported total rejects the snapshot. |
| `lever:company` | [Lever Postings](https://github.com/lever/postings-api) | Global host, 100 rows per page. Ten full pages without a short page fail closed. EU host unsupported. |
| `ashby:company` | [Ashby job board](https://developers.ashbyhq.com/docs/public-job-posting-api) | Listed postings only. Uses publication date, job and apply URLs and optional compensation summary. |

Each provider has a fixed HTTPS endpoint. Requests reject redirects and are limited to 12 seconds and 12 MB per page. The local daily board ceiling is 500 requests per provider across all configured boards. This ceiling does not grant permission or replace publisher limits. Pages, failures and retries consume reservations. Check Settings for remaining requests, cooldowns and recent outcomes. Budgets reset at UTC midnight. Lever and Ashby use the token as employer identity, so company aliases may require review.

## Optional search index

Discover always offers a manual search link. Saving a query alone leaves automation off. Only configure [Brave Web Search](https://api-dashboard.search.brave.com/documentation/services/web-search) with approved API access and explicit [storage rights](https://brave.com/search/api/). API access alone does not establish storage rights. Keep the defaults for zero spending. A local request cap cannot guarantee provider billing.

- Set BRAVE_SEARCH_API_KEY on the server only. Never use a VITE_ variable.
- BRAVE_STORAGE_ALLOWED must be true only when the applicable terms allow storage of result URLs for this use.
- BRAVE_DAILY_LIMIT defaults to 0. A positive integer permits up to 100 requests per UTC day. Set a limit within your approved allowance. Restart the local server after configuration changes.
- In Discover save a query, check **Enable index requests**, select its interval and update the schedule. **Run search** triggers a single enabled query. To stop, uncheck and update. Queued work rechecks authorization.
- A search requests up to 20 links on one page. Coverage is partial. Search freshness never supplies a job publication date or proof of closure. Only canonical LinkedIn post links enter pending review. The worker does not fetch social pages, store snippets or use session credentials.
- Open the original yourself, paste details you may process, correct extracted facts and confirm or dismiss. Only confirmation imports the selected post. Dismissal retains its URL for deduplication. Disabling search hides pending links and stops requests. It does not erase retained records. Review retention obligations before enabling.

Tests supply synthetic responses. No current live integration claim follows from a passing contract test.
