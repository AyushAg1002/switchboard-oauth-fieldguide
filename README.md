# Switchboard

[Open the OAuth field guide](https://switchboard-oauth-fieldguide.ayush-agarwal542904.chatgpt.site)

Switchboard helps an agent builder plan a first customer connection. Enter an app name or its official website to see who owns the next step, how much work to budget and what could delay the pilot. When public sources leave OAuth eligibility or review time unresolved, the guide identifies what to check before promising a date.

To try it, search for `GitHub` by name. Read **Next action**, follow a numbered source, then choose **Register my own client** where offered to see how the registration work changes. For a reviewed example, open Slack and switch from posting a weekly update to listening for new messages. The managed app and the pilot test both change. [Reviewer walkthrough](docs/user-guide.md)

## Run locally

Requires Node 22.13 or newer.

```sh
npm ci
npm start
```

Open http://127.0.0.1:4173. Run `npm test` for the regression suite and `npm run build` for the deployable Worker.

## Product decisions

- Start with the next action and its owner. Keep hands-on estimates separate from provider approval waits.
- Check the managed Composio route before asking a developer to register an OAuth client.
- Show scope and distribution choices where they change what the developer can ship. A registered provider app can serve many users, each with an independent connection and consent.
- Offer an editable pilot or registration worksheet. Copy the draft to send your edits. The guide link preserves the sourced version.
- Keep dated evidence beside instructions. Setup observations, documented requirements and unresolved questions have separate labels.
- Share the selected use case in the current reviewed library, or share a dated snapshot of a live result. A snapshot encodes the public findings in the URL fragment, compresses them where supported and opens without another research request.

## How live research works

`core/research.mjs` reads the current Composio catalog, resolves the provider and follows official public developer documents through a public document reader. Discovery has request, byte and time limits. Unconfirmed providers produce a guide with the specific unanswered question and a next action. An interpretable sentence ranker, trained with Azure Sol labels, prioritizes short setup instructions from newly fetched provider documentation. Its weights run locally inside the public service. The same schema supports a larger reviewed library. See [model notes](docs/model-notes.md) for the small training and holdout experiment.

`core/synthesis.mjs` optionally uses Azure to select and order existing sourced actions. It cannot introduce new claims, links or approval estimates. Local operators can supply `FIELDGUIDE_AZURE_ENDPOINT`, `FIELDGUIDE_AZURE_KEY`, `FIELDGUIDE_AZURE_MODEL` and `FIELDGUIDE_CALL_LIMIT` through the process environment. The local default is eight reserved calls per server process. Zero disables calls. Public deployment can research without these credentials.

## Validation and boundaries

[Field notes](docs/field-notes.md) describe the live checks, corrections and account handoffs. The examples cover Slack sender identity and message triggers, selected-file versus whole-Drive access, and Shopify custom versus public distribution. Live probes also covered Linear, Asana, Firecrawl and Mastodon developer documentation.

The regression suite covers provider identity, mixed authentication methods, private inputs, unavailable sources, shared snapshots, decompression limits, joined requests and optional Azure fallback. Desktop and mobile browser checks exercise scenario switching, copy, history, live progress and shared snapshots.

Public documents can be unavailable, stale or gated. The research path depends on Composio, Wikidata, the public Jina reader and a backup Markdown reader. Broad name discovery may require an official domain to disambiguate. Automatic discovery does not establish a completed OAuth connection or provider approval. Estimated setup effort is a planning estimate. A real project, customer account and consent are needed to finish the authenticated checks recorded in the field notes.

The live service caches documented results in memory for four hours and joins concurrent lookups per Worker instance. Anyone with a live snapshot link can forward it or edit the encoded findings. Check its sources and date before acting. Credentials, consent and provider submissions stay in the developer’s own tools.

## Documentation

- [User guide and reviewer walkthrough](docs/user-guide.md)
- [Provider setup and validation](docs/provider-validation.md)
- [Research architecture and evidence](docs/research-architecture.md)
- [Development and operations](docs/development.md)
- [Field notes](docs/field-notes.md) and [model notes](docs/model-notes.md)

## Deployment

`scripts/build.mjs` bundles the React client, local fonts and research backend into `dist/server/index.js`, a Cloudflare-compatible ES module. The source includes the Sites hosting identity in `.openai/hosting.json`. No provider credential is included in the client or deployment archive.
