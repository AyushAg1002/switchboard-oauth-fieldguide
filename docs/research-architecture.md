# How a live lookup works

The lookup answers three questions independently. Does Composio offer a managed client for this product? Does the provider let another application request access to a user's account? What does this particular pilot need before its first connection? Each answer has a different source. For example, OneDrive's catalog entry establishes a managed client. Immich's sign-in documentation describes setting up an outside identity provider. Reading that page establishes how someone signs in to Immich. It leaves delegated access to the Immich API unresolved. [Composio OneDrive toolkit](https://docs.composio.dev/toolkits/one_drive) · [Immich OAuth documentation](https://docs.immich.app/administration/oauth/)

```mermaid
flowchart TD
    A[App name or public website] --> B{Reviewed example selected?}
    B -->|Yes| C[Load the selected scenario]
    B -->|No| D[POST /api/research]
    D --> E{Already cached or in progress?}
    E -->|Yes| F[Return the saved result or join the running lookup]
    E -->|No| G[Resolve toolkit and provider identity]
    G --> H[Read provider documents and follow selected links]
    H --> I[Build guide, citations and open questions]
    I --> J{Operator enables Azure ordering?}
    J -->|Yes| K[Validate a proposed ordering of existing items]
    J -->|No| L[Stream the guide]
    K --> L
    C --> M[Open or share]
    F --> M
    L --> M
```

The browser has reviewed scenarios for Slack, Google Drive and Shopify. A documentation-URL retry can explicitly request live research. The browser processes progress and terminal events from the Worker, validates the guide, and renders the next action, owner, setup material, citations and remaining questions. The same Worker entry point runs under the local Node server. [Browser lookup](../app/page.tsx) · [Worker entry point](../worker/index.mjs) · [Guide shape](../app/guide-types.ts)

## Finding the right product

1. **Interpret the input.** A name produces a compact slug and, where different, an underscore-separated slug. A website contributes its host and can supply a developer-documentation path. URL normalization removes query parameters and fragments, upgrades HTTP to HTTPS, and drops unfamiliar or potentially private paths. An ambiguous name can be retried with the publisher's website.
2. **Check the catalog.** Direct Markdown probes must have a product title, authentication field and slug matching the requested record. If guessed slugs fail, the engine scans Composio's live toolkit directory for a unique normalized name or slug and verifies the fetched record against it. This resolves `OneDrive` to `one_drive`. A request ending in *Online*, *Desktop*, *Cloud* or *Enterprise* can match a base product only when its toolkit text mentions the full requested edition. This matters for QuickBooks Online.
3. **Identify the publisher.** An explicit site, a brand-matched toolkit reference, or an unambiguous matching domain in catalog examples can establish the starting site. The remaining fallback searches Wikidata for an exact normalized label or reported label/alias, checks product-like descriptions, and reads the official-website property for up to three candidates. Accepted website claims must converge on one host after removing `www.`. Explicit URLs need corroboration before inheriting a similarly named toolkit. Either the catalog identity or the provider identity can remain unresolved.
4. **Keep the decisions separate.** The toolkit's authentication schemes establish which methods Composio lists. Its managed-client field reports whether Composio supplies the client. A toolkit that lists both an API key and OAuth can still offer managed OAuth. A custom-credentials FAQ alone does not change that decision. [Identity and catalog implementation](../core/research.mjs) · [Composio toolkit directory](https://docs.composio.dev/toolkits)

## Reading provider documents

The server contacts a fixed set of discovery services. Composio hosts its own catalog. Wikidata receives the product name when identity lookup is needed. Provider pages are fetched through Jina Reader and Markdown.new. Jina normally runs first. For recognized distribution, approval and quota-policy paths, Markdown.new gets the first attempt to retain exceptions in boxed notes. The reader receives the selected public URL. The server applies its URL filters before passing a URL to a reader. They reject IP literals, embedded credentials, nondefault ports and selected local-use domains. The server requests manual HTTP redirect handling from its direct upstreams and checks reported source and final URLs against the expected site when that metadata is present. The upstream readers perform their own retrieval. The same-site check uses a small suffix heuristic with several hosted-service exceptions, so it has less coverage than the complete Public Suffix List. [Retrieval and URL validation](../core/research.mjs)

The first wave checks up to two starting pages, prioritizing a supplied documentation path and relevant catalog links. Later waves follow same-site OAuth, authentication and developer links. The engine can read `llms.txt`, a documentation sitemap, or a linked English sitemap. A spare slot can follow a first-party guide titled *Connect* or *Getting started*. Indexes supply leads. A final OAuth citation comes from a substantive provider page. Once OAuth is established, the engine can follow one linked first-party review or eligibility policy within the same time and request budget. A submitted policy page can also supply this evidence directly when the toolkit already confirms OAuth.

| Research budget | Implemented limit |
|---|---|
| Distinct upstream addresses per lookup | 26. Repeated addresses reuse their first promise, including an unsuccessful read. |
| Body bytes decoded per address | 85,000, or 230,000 for the full Composio toolkit index. Later content can be missed. |
| Shared network window | 18.5 seconds from creation of the per-lookup reader. A new read is skipped under 250 ms remaining. The window covers research reads. UI rendering, cleanup and optional model ordering have separate timing. |
| Per-address abort timers | Default 4.9 s, toolkit index 3.6 s, managed-auth directory 3.2 s, Wikidata search 2.6 s and website claims 2.8 s. Provider readers get 3.4 s and 4.4 s respectively, subject to the remaining window. |

## From sources to a guide

| Finding | Guide behavior |
|---|---|
| Toolkit lists user OAuth and explicitly offers managed credentials | Recommend managed OAuth. The pilot user still consents. The guide calls out customer-side installation policy and permission fit. |
| Toolkit lists user OAuth and explicitly requires a developer-owned client | Recommend registering a client and creating a custom Composio auth configuration. |
| Provider documentation establishes delegated OAuth while compatible toolkit user OAuth is unconfirmed | Describe the provider route. Keep Composio compatibility open. |
| Toolkit lists only an alternative method, or only machine credentials, and a separate delegated flow is unconfirmed | Explain the listed method and the unresolved user-consent requirement. |
| User OAuth is listed with unclear managed status, or the sources establish too little | Return the narrower finding and a next action, such as checking auth-config options or supplying the exact developer guide. |

Provider classification looks for an OAuth description and concrete flow details in developer context. It filters common distractions including link-only navigation, markup examples, external sign-in instructions, and pages dedicated to enterprise MCP or machine credentials. The rules can miss a real flow. Stronger evidence can also arrive from another page on the same lookup. Where multiple pages qualify, the engine favors concrete request paths, a registration destination or a review estimate. App-creation links take priority over general settings. Revocation and connected-app management pages are filtered out.

The guide separates account eligibility, permitted pilot audience and provider review. A policy page can establish an account requirement, initial client capacity, a review threshold, or different rules for private and public distribution. It does not establish OAuth registration on its own. Recognizable timing language on an OAuth or review page can supply a provider estimate. A marketplace listing estimate is attached to its distribution blocker and leaves the pilot wait open. The **15–30 minute** managed estimate and **30–90 minute** developer-owned estimate are product planning ranges. A customer account, permission grant and successful API action still need to be tested. [Decision rules](../core/research.mjs) · [Field observations](field-notes.md)

**Evidence labels.** Live lookup uses *Documented* for a supported fact and *Unverified* for an inconclusive source such as a reachable homepage. Reviewed scenarios can carry *Tested* observations. The action's citation IDs identify the relevant evidence record. The guide date is the UTC day the guide was generated. Upstream pages may have changed before or since retrieval.

**Local ranking.** A checked-in classifier ranks short candidate sentences from a qualified provider document. The extractor considers the first 350 raw lines, rejects context-free table fragments and examples, and permits one note of 5–20 words at a score of at least 0.50. The quoted note stays tied to that page. The score measures suitability for a setup guide. It has no bearing on whether the provider approved an application. [Ranker](../core/evidence-ranker.mjs) · [Training and holdout checks](model-notes.md)

**Optional Azure ordering.** The research service uses this pass only with an operator endpoint, key and successful call reservation. The model receives clipped candidate actions, blockers and evidence descriptions. Eligible actions cite one of the first ten documented or tested records. The code considers the first twelve steps and twelve blockers, caps the serialized candidate data at 9,500 UTF-8 bytes and requests up to 640 completion tokens. Accepted responses identify existing records by integer ID. Omitted items are retained. An accepted ordering can change the next action and presentation order. Source links, guide text and requirements remain those assembled by the research engine. Prerequisite ordering is requested in the prompt and still requires judgment. Invalid IDs, refusals, upstream errors and timeouts preserve the original guide. The default model timeout is 12 seconds. [Model call and validation](../core/synthesis.mjs)

## HTTP and operating behavior

Send `POST /api/research` with an `application/json` body and a string `query`. The server accepts at most 2,048 body bytes and a trimmed query up to 240 UTF-16 code units. Name parsing applies a separate limit of 75. A supplied Origin header must match the request origin. The service accepts ordinary command-line requests without an Origin header. Successful admission returns newline-delimited JSON. Each line is a `progress`, `result` or `error` event. A client must check the terminal event even after HTTP 200. [Request handling](../core/research-service.mjs)

| Condition | Observable outcome |
|---|---|
| Unsupported method | HTTP 405 with `Allow: POST`. |
| Malformed, missing or oversized request | HTTP 400 with one error event. A value rejected later by provider-input validation can instead produce a terminal stream error. |
| Mismatched supplied origin | HTTP 403. |
| Four distinct lookups already active, or 32 listeners already attached to this job | HTTP 429 for an additional distinct lookup or listener, respectively. These limits apply within one handler instance. |
| Reader timeout, missing docs, ambiguous identity or incomplete evidence | Usually HTTP 200 with a partial guide. An unexpected lookup exception produces a terminal error event. |

Concurrent requests for the same cache key subscribe to one lookup. A late subscriber receives its latest progress state. Closing a tab unsubscribes that listener while the job can still finish for others. Keys use the trimmed query and lowercase ordinary names. Queries containing URL punctuation retain case. Results carrying at least one *Documented* or *Tested* item can be reused for four hours. At most 64 results are retained per handler. Expiry and oldest-insertion eviction happen during cleanup. A cache hit returns the saved guide without another research or model call. The HTTP response uses `no-store`. The service keeps its own result map in memory, so different Worker instances can return different cached results.

The local runner reserves up to eight optional Azure calls per process by default. `FIELDGUIDE_CALL_LIMIT` accepts a finite integer budget clamped to 0–40 after flooring. A reservation can still end in fallback, and a restart resets the local counter. This controls calls rather than subscription charges. Normal live research and fixture tests need no Azure credential. [Local runner](../scripts/serve.mjs)

## Reproduce and inspect

From the repository root, run the fixture-based tests and start the local service. After `npm start` reports its local address, use a second terminal for the request.

```sh
npm ci
npm test
npm start
```

```sh
curl --no-buffer --silent --show-error \
  -H 'Content-Type: application/json' \
  --data '{"query":"OneDrive"}' \
  http://127.0.0.1:4173/api/research
```

Read `routeLabel`, `next`, `evidence` and `openQuestions` in the result. Repeat the same request in the same process to see the recent-result event if the guide had documented evidence. To inspect research independently of the HTTP cache and optional Azure layer, call the engine directly.

```sh
node --input-type=module -e '
  import {research} from "./core/research.mjs";
  const g = await research("https://docs.gitea.com/development/oauth2-provider/", {
    onProgress: message => console.error(message)
  });
  console.log(JSON.stringify({route: g.routeLabel, next: g.next, sources: g.evidence}, null, 2));
'
```

The Gitea probe uses the network. Compare any reported client-registration claim with the linked source. A fixture test is repeatable even when that site is unavailable. Coverage includes exact product identity and edition matching, a sign-in consumer, two reader services, a missing provider, an API-key-only case, optional model fallback, joined requests and malformed snapshots. [Research tests](../tests/research.test.mjs) · [HTTP and sharing tests](../tests/experience.test.mjs) · [Ordering tests](../tests/synthesis.test.mjs)

## Sharing and privacy

A reviewed link contains the example and scenario IDs. A live link carries a versioned copy of the guide in the URL fragment, base64url-encoded and gzip-compressed when supported. A fresh browser can display that snapshot without another provider lookup. The share path caps encoded payloads at 34,000 characters and uncompressed guide JSON at 60,000 UTF-8 bytes. It validates shape, date format, payload limits and HTTPS link syntax on read. Anyone who has a live link can read or edit its contents. The fragment has no signature, encryption or independent proof of provenance. The cited provider page is the place to check a material claim. [Sharing implementation](../core/sharing.mjs)

Submit public names and documentation URLs. The browser initially sends the entered query to the research service. A documentation-like path can still contain account-specific text even after query and fragment removal. Provider readers receive the normalized URL. Identity lookup can send the product name to Wikidata, and an enabled Azure pass receives bounded excerpts of the assembled evidence. Registration, private dashboards, customer consent and production approval remain with the account owner and provider.
