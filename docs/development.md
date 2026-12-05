# Development and operations

Switchboard is a Node-built React application packaged as a Cloudflare-compatible Worker. The local server invokes that same Worker interface. Source files, the package lock and the generated Worker are separate: commit source and lockfiles, and rebuild `dist` for deployment.

## Local setup

Use Node 22.13 or newer and npm, then run the following from the repository root.

```sh
npm ci
npm test
npm start
```

Open `http://127.0.0.1:4173`. The server rebuilds on startup. Stop it with Ctrl-C. `HOST` and `PORT` select the listening address and port; the defaults are `127.0.0.1` and `4173`. Changing `HOST` can expose the local server to other machines.

`npm run build` emits `dist/server/index.js`, `dist/.openai/hosting.json` and `dist/package.json`. The build bundles application assets, fonts and the Worker. `npm test` runs the Node test files in `tests/`.

## Research endpoint

The endpoint accepts an app name or an official website. For example, with the local server running:

```sh
curl --no-buffer http://127.0.0.1:4173/api/research \
  -H 'Content-Type: application/json' \
  --data '{"query":"Linear"}'
```

The response is newline-delimited JSON. Events have a `type` of `progress`, `result`, or `error`. A `result` contains a `guide` object. A `200` response can still contain an error event after streaming starts; consumers should read the complete stream. A guide can be a partial result when provider evidence is unavailable. Input is capped at 2,048 bytes and a query at 240 characters; the research layer applies narrower validation to names and URLs.

An optional `clientMode` field accepts `managed` or `own`. The default is `managed`. Where evidence supports both choices, `own` requests a developer-owned client route and registration worksheet. The requested route does not establish that a provider offers it; the guide may instead explain what remains unconfirmed. Cache entries and joined jobs are separated by client mode.

The running service coalesces requests for the same lookup, permits four distinct research jobs per instance, limits each job to 32 listeners and caches documented results for four hours. Cache entries and job limits are per process or Worker instance, not globally coordinated. A caller disconnecting does not cancel the shared job.

## Optional Azure review in the local server

The public demo works without an inference key. The local server can optionally reserve Azure review calls when the endpoint and key are configured. The model and call limit are optional.

| Variable | Purpose |
| --- | --- |
| `FIELDGUIDE_AZURE_ENDPOINT` | Azure inference endpoint accepted by `core/synthesis.mjs`. |
| `FIELDGUIDE_AZURE_KEY` | Server-side Azure credential. |
| `FIELDGUIDE_AZURE_MODEL` | Optional deployment name; defaults to `gpt-6.2-sol`. |
| `FIELDGUIDE_CALL_LIMIT` | Calls reserved per local server process, default 8, capped at 40. Set to `0` to disable. |

Set secrets through the operating environment or a secret manager; do not commit them or put them in browser code. Restarting the local process resets its counter, so this is not a billing cap. Cached guides can avoid another review call. The review selects existing sourced records and falls back to the original guide on an invalid response or an unavailable service. The local server logs the model, outcome and reported total tokens when provided; this does not provide a currency total.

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
