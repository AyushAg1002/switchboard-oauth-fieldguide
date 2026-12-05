# How the live lookup picks a passage

The lookup resolves the provider and checks its public sources first. A 3 KB logistic regression model then ranks candidate sentences by how directly they help a developer connect a first customer. The selected text stays attached to its source. A high score measures relevance, not factual certainty or permission to launch.

**Training.** Azure `gpt-6.2-sol` labelled 48 original paraphrases and synthetic documentation distractions in two batches. It labelled 27 actionable and 21 noise. The two completed calls used 1,019 tokens in total. An earlier `gpt-5-mini` attempt spent 1,480 tokens without returning usable labels. The classifier learns the weights of 16 interpretable indicators, including prerequisite wording, human approvers, callback settings and navigation language. Training and usage details are dated December 5, 2026.

The training paraphrases draw on official setup guides for [Slack](https://docs.composio.dev/toolkits/slack), [Google Drive](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [Shopify](https://shopify.dev/docs/apps/launch/distribution/select-distribution-method), [Linear](https://linear.app/developers/oauth-2-0-authentication) and [Notion](https://developers.notion.com/guides/authorization/overview).

**A small check on a new provider.** Eight Strava examples were set aside before Azure annotation and fitting. At a threshold of 0.50, four setup or eligibility sentences scored 0.826–0.951 and four distractions scored 0.079–0.448. A developer-subscription prerequisite ranked above a generic OAuth definition. The sample is too small to estimate accuracy across providers or languages. [Strava developer guide](https://developers.strava.com/docs/getting-started/)

**Reproduce it.** Run `python3 scripts/train-ranker.py` from the repository root to refit the checked-in weights from the recorded labels and print the held-out scores. Run `node --test tests/ranker.test.mjs` for runtime checks. The published classifier runs locally on fresh source text for each live research request.
