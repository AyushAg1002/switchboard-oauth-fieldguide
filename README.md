# Switchboard

[Open the OAuth field guide](https://switchboard-oauth-fieldguide.ayush-agarwal542904.chatgpt.site)

Switchboard helps an agent builder get a first customer connected. Enter an app name or official website, or start with Slack, Google Drive and Shopify. Each reviewed example has two scenarios whose permission or distribution requirements change the recommended path. For live guides where both options are documented, choose a managed client or research registration of your own OAuth client.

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
- Offer an editable local pilot or registration worksheet. Copy its contents for a handoff; local edits are not included in the shared guide snapshot.
- Keep dated evidence beside instructions. Setup observations, documented requirements and unresolved questions have separate labels.
- Share a compressed guide snapshot in the URL fragment. A fresh browser can open the same research without another provider fetch or model call. The link contains public guide content and has a validated size limit.

## How live research works

`core/research.mjs` reads the current Composio catalog, resolves the provider and follows official public developer documents through a public document reader. Discovery has request, byte and time limits. Unconfirmed providers produce a guide with the specific unanswered question and a next action. An interpretable sentence ranker, trained with Azure Sol labels, prioritizes short setup instructions from newly fetched provider documentation. Its weights run locally inside the public service. The same schema supports a larger reviewed library. See [model notes](docs/model-notes.md) for the small training and holdout experiment.

`core/synthesis.mjs` optionally uses Azure to select and order existing sourced actions. It cannot introduce new claims, links or approval estimates. Local operators can supply `FIELDGUIDE_AZURE_ENDPOINT`, `FIELDGUIDE_AZURE_KEY`, `FIELDGUIDE_AZURE_MODEL` and `FIELDGUIDE_CALL_LIMIT` through the process environment. The local default is eight reserved calls per server process. Zero disables calls. Public deployment can research without these credentials.

## Validation and boundaries

[Field notes](docs/field-notes.md) describe the live checks, corrections and account handoffs. The examples cover Slack sender identity and message triggers, selected-file versus whole-Drive access, and Shopify custom versus public distribution. Live probes also covered Linear, Asana, Firecrawl and Mastodon developer documentation.

The regression suite covers provider identity, mixed authentication methods, private inputs, unavailable sources, shared snapshots, decompression limits, joined requests and optional Azure fallback. Desktop and mobile browser checks exercise scenario switching, copy, history, live progress and shared snapshots.

Public documents can be unavailable, stale or gated. The research path depends on Composio, Wikidata, the public Jina reader and a backup Markdown reader. Broad name discovery may require an official domain to disambiguate. Automatic discovery does not establish a completed OAuth connection or provider approval. Estimated setup effort is a planning estimate. A real project, customer account and consent are needed to finish the authenticated checks recorded in the field notes.

The live service caches documented results in memory for four hours and joins concurrent lookups. Cache and concurrency bounds apply per Worker instance. Shared fragments are editable snapshots and should be assessed with their linked sources and date. This take-home demonstrates a focused slice and is not a production credential manager.

## Documentation

- [User guide and reviewer walkthrough](docs/user-guide.md)
- [Provider setup and validation](docs/provider-validation.md)
- [Research architecture and evidence](docs/research-architecture.md)
- [Development and operations](docs/development.md)
- [Field notes](docs/field-notes.md) and [model notes](docs/model-notes.md)

## Deployment

`scripts/build.mjs` bundles the React client, local fonts and research backend into `dist/server/index.js`, a Cloudflare-compatible ES module. The source includes the Sites hosting identity in `.openai/hosting.json`. No provider credential is included in the client or deployment archive.
