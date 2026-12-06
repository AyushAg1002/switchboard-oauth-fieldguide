# Switchboard

[Open the OAuth field guide](https://switchboard-oauth-fieldguide.vercel.app) · [Source repository](https://github.com/AyushAg1002/switchboard-oauth-fieldguide)

Switchboard helps an agent builder plan a first customer connection. Enter an app name or its official website to see who owns the next step, how much work to budget and what could delay the pilot. When public sources leave OAuth eligibility or review time unresolved, the guide identifies what to check before promising a date.

To try a live lookup outside the reviewed library, enter `GitHub` or another app's official website. Read **Next action**, follow a numbered source, then choose **Register my own client** where offered. Open **Share guide** and copy the link to see the same findings in a fresh browser. For a reviewed example, switch Slack from posting a weekly update to listening for new messages. The managed app and pilot test both change. [Reviewer walkthrough](docs/user-guide.md)

## Run locally

Requires Node 22.13 or newer.

```sh
npm ci
npm start
```

Open http://127.0.0.1:4173. Run `npm test` for the regression suite and `npm run build` for the deployable Worker.

## Product decisions

- Review six scenarios across three providers in depth. Slack tests sender identity and incoming events, Drive tests how much customer data a grant exposes, and Shopify tests the difference between one merchant and a public listing.
- Start with the next action and its owner. Check whether Composio supplies a suitable client before asking the developer to register one. A single provider app can serve many users, each with their own consent and connection.
- Separate hands-on effort from approval waits. Date each guide and label what was tested, documented or left open.
- Make the handoff portable. Copy an edited worksheet to send your pilot details. Share a guide link to send the reviewed scenario or a dated snapshot of live findings.

## How live research works

The hosted research agent looks up the current Composio toolkit, resolves the publisher and follows official developer documents. Rules choose the client route and assemble the guide from the evidence found. A small sentence ranker trained with Azure Sol labels can surface a setup instruction from a newly fetched page. These steps run without a model API key. If only the Composio catalog is cited, check the provider's registration and review rules before committing to a launch date. [Research architecture](docs/research-architecture.md) · [Model and holdout](docs/model-notes.md)

Local operators can optionally enable Azure to prioritize existing sourced actions. The service validates the model's selections and keeps the original guide if the call fails. [Optional Azure setup and call cap](docs/development.md#optional-azure-review-in-the-local-server)

## Validation and boundaries

Slack returned HTTP 200 to a signed-out token check with `ok: false` in the body. Its guide now asks the agent to match the workspace and user IDs on an authorized connection before testing a post or event. The developer registers the client when needed, the customer grants access, and the provider decides approval. The field notes record which parts of those handoffs were exercised. [Field notes and setup attempts](docs/field-notes.md)

Ambiguous names may need an official domain. Gated, unavailable or missed provider pages can leave requirements unresolved. Live findings can be cached for four hours. Snapshot recipients can forward or edit the encoded findings, so check the sources and date before acting. Keep credentials in your own tools.

## Documentation

- [User guide and reviewer walkthrough](docs/user-guide.md)
- [Provider setup and validation](docs/provider-validation.md)
- [Research architecture and evidence](docs/research-architecture.md)
- [Development and operations](docs/development.md)
- [Field notes](docs/field-notes.md) and [model notes](docs/model-notes.md)

## Deployment

The public demo uses Vercel. `vercel.json` builds the browser assets with `node scripts/build.mjs --vercel` and serves the live research endpoint from `api/research.mjs`. The same repository also supports the existing Cloudflare-compatible Worker build with `npm run build`.
