# Development and operations

Switchboard is a Node-built React application packaged as a Cloudflare-compatible Worker. The local server invokes the same Worker interface. Commit source and the package lock, then rebuild `dist` for deployment. [Build script](../scripts/build.mjs) · [Worker entry point](../worker/index.mjs)

## Local setup

Use Node 22.13 or newer and npm, then run the following from the repository root.

```sh
npm ci
npm test
npm start
```

Open `http://127.0.0.1:4173`. Both `npm start` and `npm run dev` build once and start the server. Restart after editing the source. Stop the server with Ctrl-C. `HOST` and `PORT` select the listening address and port, with defaults of `127.0.0.1` and `4173`. [Package scripts](../package.json) · [Local server](../scripts/serve.mjs)

`npm run build` emits `dist/server/index.js`, `dist/.openai/hosting.json` and `dist/package.json`. The build bundles application assets, fonts and the Worker. `npm test` runs the Node test files in `tests/`.

## Research endpoint

The endpoint accepts an app name or an official website. Run this request against the local server.

```sh
curl --no-buffer http://127.0.0.1:4173/api/research \
  -H 'Content-Type: application/json' \
  --data '{"query":"Linear"}'
```

The response is newline-delimited JSON. Events have a `type` of `progress`, `result`, or `error`. A `result` contains a `guide` object. Read through the terminal event because an HTTP 200 stream can end in an error. A guide can contain a partial result when provider evidence is unavailable. The service caps the request body at 2,048 bytes and the trimmed query at 240 UTF-16 code units. The research layer limits names to 75 code units and applies separate URL validation.

An optional `clientMode` field accepts `managed` or `own`. Omitting it or sending `null` prefers managed OAuth when available. If the toolkit lists user OAuth and marks a managed client unavailable, the default also returns the developer-owned route. For an app with both routes documented, request `{"query":"Linear","clientMode":"own"}` to see registration and its worksheet. If support is unclear, read the guide's next action and open questions. An unsupported mode value returns HTTP 400. [Request handling](../core/research-service.mjs) · [Route decisions](research-architecture.md)

The running service coalesces requests by normalized query and client mode. It permits four distinct research jobs per handler instance, limits each job to 32 listeners and retains up to 64 results with documented or tested evidence for four hours. A caller disconnecting drops its subscription. Other listeners can still receive the shared result.

To reproduce the take-home flow, open a reviewed scenario for Slack, Google Drive or Shopify, then submit an unfamiliar provider's public developer URL through the main search. Inspect the source behind the next action and compare hands-on effort with the external wait. Choose **Share guide**, select **Copy link** and open the link in a fresh browser. The link preserves the sourced research. **Copy worksheet** or **Copy handoff** carries any edits made by the tester. The walkthrough identifies what each reviewed pilot should demonstrate. [Reviewer walkthrough](user-guide.md) · [Recorded setup attempts](field-notes.md)

## Optional Azure review in the local server

The public demo works without an inference key. The local server can optionally reserve Azure review calls when the endpoint and key are configured. The model and call limit are optional.

| Variable | Purpose |
| --- | --- |
| `FIELDGUIDE_AZURE_ENDPOINT` | HTTPS origin for one resource under `services.ai.azure.com`, `openai.azure.com` or `cognitiveservices.azure.com`. The helper accepts the root, `/openai/v1` or `/openai/v1/chat/completions` and sends the request to the last path. |
| `FIELDGUIDE_AZURE_KEY` | Server-side Azure credential. |
| `FIELDGUIDE_AZURE_MODEL` | Optional deployment name, default `gpt-6.2-sol`. |
| `FIELDGUIDE_CALL_LIMIT` | Calls reserved per local server process, default 8, capped at 40. Set to `0` to disable. |

Keep the credential in the server environment or a secret manager. The Azure request includes clipped guide text and evidence descriptions and requests up to 640 completion tokens, with a default timeout of 12 seconds. The process reserves a call before candidate validation, so a reservation can be used even when inference is skipped. A cache hit skips the reservation. Restarting resets the counter. Check the Azure account for actual charges. [Ordering request and validation](../core/synthesis.mjs) · [Reservation logic](../core/research-service.mjs)

When the optional pass runs, the local server logs `applied` for an accepted reordering, `unchanged` for a valid response that preserves the order, or `fallback` when the original guide is returned after a validation, eligibility or service problem. It logs total tokens when Azure supplies valid usage. A skipped reservation produces no Azure review log. [Local logging](../scripts/serve.mjs)

The Worker invokes Azure review only when its environment includes the key, endpoint and a `reserveModelCall` function. Supplying environment variables alone to a generic Worker deployment does not implement a shared budget or enable that function. Consult the host's own controls before enabling a publicly accessible paid inference path.

## Troubleshooting

- If a lookup is ambiguous or incomplete, retry with the provider's official developer-document URL. Check each cited page and date before acting.
- If several lookups are running, the service may return a temporary capacity error. Retry after a job finishes.
- If live sources cannot be fetched, the application can return an incomplete guide. Composio, Wikidata, Jina Reader and the backup Markdown reader are external dependencies; their availability and coverage vary.
- If a shared guide cannot be opened, check whether the URL fragment was truncated in transit. Shared fragments are bounded, editable snapshots and should be checked against the original sources.
- If a local port is in use, set an unused `PORT` before `npm start`.
- If optional Azure review returns the original ordering, inspect the local status log and verify endpoint, deployment, network and call limit. The source-backed guide remains available when review fails.

## Source map

`core/examples.mjs` contains reviewed guides. `core/research.mjs` discovers and builds live guides. `core/research-service.mjs` implements the streaming endpoint and cache. `core/evidence-ranker.mjs` ranks candidate passages. `core/synthesis.mjs` performs optional Azure review. `core/sharing.mjs` validates and encodes snapshots. `app/` contains the interface and `worker/index.mjs` serves assets and the endpoint. The remaining documents in this directory record field validation and model limitations.
