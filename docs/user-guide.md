# Using Switchboard for a first customer pilot

Start with one action your customer wants an agent to take. “Send our weekly update to Slack” and “respond when someone posts in a channel” need different connection plans. Switchboard helps you choose a route, identify the next person who can move it forward, and give that person the same guide. You can explore it while signed out. [Open Switchboard](https://switchboard-oauth-fieldguide.ayush-agarwal542904.chatgpt.site)

## Find a route and act on it

1. Enter the app name or its public website in **App name or website** and select **Find guide**. The **Guide library** also opens reviewed examples for Slack, Google Drive and Shopify. In a reviewed guide, use the **Use case** buttons to choose your customer's job.
2. Read **Next action** and its owner. A **Managed OAuth** route uses a provider client that Composio maintains. When live research supports both paths, **OAuth client** offers **Use Composio’s client** and **Register my own client**. Selecting a different path researches its setup. You can keep reading the current guide or cancel while the check runs. One registered client can serve multiple users. Each user still authorizes their own connection.
3. Read **Hands-on effort** and **External wait** separately before giving anyone a date. The reviewed estimates assume access to the relevant accounts and project permissions. A customer admin’s install policy can hold up a short configuration task. A provider’s public distribution review is a separate wait.
4. Open the suggested step or use **In this guide** to reach **Setup material** when available. A reviewed example offers **Copy** for its command, configuration fragment or acceptance test. Live guides can offer an editable **Handoff draft** or **Registration draft** prefilled with the next action, owner and relevant sources. Add a nonsecret pilot action or test result and use **Copy handoff** or **Copy worksheet**. Draft edits stay in the open guide. Its shared link opens the sourced version.
5. Before handing off, inspect a numbered citation where available and read **Open questions**. Give your teammate the guide, the action they own and the observation that would make the pilot ready. For a Slack listener, check whether workspace policy requires an admin to approve the install. Once connected, the developer still needs to observe a real channel event to establish that the pilot works.

On desktop, **In this guide** is the section list on the left. On a phone it is a selector above **Next action**. Both jump to a section. The **Use case** buttons near the app name change the scenario. **New lookup** returns the cursor to the search field.

## Walk through an unfamiliar app

Try Notion first, then bring an app outside the three reviewed examples. This walkthrough moves from a managed pilot to registering a client for an integration that needs its own identity.

1. From the home page or **New lookup**, enter `https://developers.notion.com/docs/authorization` and select **Find guide**. **Try Notion** submits the same URL. Watch the activity below the search field. A recent documented result can be reused for up to four hours on the same running service instance.
2. Read **Research guide**, **Next action** and its owner. Select **Lookup activity** to revisit the progress messages. To verify a claim, select its numbered citation and open the source title. For a managed pilot, check what permissions Composio’s client offers and who can authorize the test resource.
3. When **OAuth client** offers both choices, select **Register my own client**. The selected button continues to identify the visible guide while the new route is researched. You can select **Cancel** to stop waiting. If the lookup fails or cannot confirm the requested route, read the message and use **Retry this route**. After success, check the new route, next action and worksheet.
4. Repeat with another app name or its official website. The two choices appear when research supports both a managed client and developer-owned registration. A guide can show a single route, or report **OAuth unconfirmed**. If it asks for more evidence, supply a public developer document with **Research URL**. A product login page alone does not establish that external developers can register a client.

In our signed-out Notion check on December 5, 2026, **Use Composio’s client** gave the developer **Start a managed Notion connection**. **Register my own client** changed the route to **Your own OAuth client**, the next action to **Open Notion developer settings**, and the setup material to **OAuth registration worksheet**. Use the portal linked in your current result and check its requirements for your intended audience.

**Try a name without a documentation URL.** Enter `GitHub` under **New lookup**. On December 5, the managed result cited Composio’s toolkit and estimated 15–30 minutes of hands-on work. Choosing **Register my own client** gave the developer **Open GitHub developer settings**, a 30–90 minute planning estimate and **No verified review timeline**. The open questions also said provider-side registration requirements still needed independent confirmation. That distinction matters when a customer wants a launch date.

### Complete the worksheet and share the right item

| What you need to send | How to prepare it |
| --- | --- |
| A managed pilot plan | Go to **Setup material** and edit **Handoff draft**. Add the agent action, the test resource, who will consent and what you expect to observe. Use **Copy handoff** to put the edited text on your clipboard. |
| A developer-owned registration plan | Open **Registration draft** in the **OAuth registration worksheet**. Compare its sourced portal and redirect instructions with your actual auth configuration. Record the registration owner, minimum permissions, pilot audience and observed test result. Use **Copy worksheet**. |
| The research behind either choice | With the desired route selected, use **Share guide**, then **Copy link**. A recipient sees a **Shared snapshot** with that route, research date, next action, sources and the original worksheet. Selecting another client mode in the recipient’s browser starts a separate lookup. |

Copy any edits you want to keep before switching routes or leaving the guide. Draft text stays in the open guide. Use nonsecret descriptions and keep client secrets, tokens and authorization codes in your own tools.

**Check the handoff in a private window.** Add `Read one demo page` to the registration draft, select **Copy worksheet** and paste into a local editor. Confirm the phrase appears. Next, open the guide’s **Copy link** URL in a private window. Confirm the same client mode and source-backed worksheet appear, then search the draft for your phrase. In the desktop-to-mobile check, the edited text appeared only in the copied worksheet. Opening the snapshot made zero research requests. To check the latter, filter the browser network panel for `/api/research` before opening the link.

## Compare the six reviewed scenarios

| Customer job | Decision the guide helps you make | What to inspect or try |
| --- | --- | --- |
| Slack · **Post a weekly update** | Select the Standard managed app. Check which user will appear as the sender. | Copy **Inspect Slack grants for Standard**, then plan a single test post to the pilot channel. [Posting guide](https://switchboard-oauth-fieldguide.ayush-agarwal542904.chatgpt.site/#/guide/slack/post) |
| Slack · **Listen for new messages** | The incoming-channel trigger leads to Legacy. The customer’s workspace policy and lower API limits can affect the pilot. | Switch scenarios and confirm the route, next action and grant-inspection command all change to Legacy. [Listening guide](https://switchboard-oauth-fieldguide.ayush-agarwal542904.chatgpt.site/#/guide/slack/listen) |
| Google Drive · **Open selected files** | Use a file picker with a developer-controlled client and the narrow `drive.file` scope. | Follow **Private-file acceptance test** with two private files. Select one, then verify the backend can read that file and cannot read the other through this grant. [File-picker guide](https://switchboard-oauth-fieldguide.ayush-agarwal542904.chatgpt.site/#/guide/google-drive/selected) |
| Google Drive · **Search the whole Drive** | Whole-Drive search changes the requested scope and may require restricted-scope review. Check eligibility before promising a launch date. | Compare the review wait with the pilot deadline. Use **Restricted-access review brief** to prepare the use case. [Whole-Drive guide](https://switchboard-oauth-fieldguide.ayush-agarwal542904.chatgpt.site/#/guide/google-drive/all) |
| Shopify · **Install for one merchant** | The developer and merchant confirm the intended store before choosing a distribution method that the Partner app will keep. | Use **One-merchant setup card** to agree the permanent store domain and who will accept the installation. [Merchant guide](https://switchboard-oauth-fieldguide.ayush-agarwal542904.chatgpt.site/#/guide/shopify/single) |
| Shopify · **List a public app** | Start the test installation from Shopify. Public distribution introduces App Store review and mandatory privacy webhooks. | Copy **Privacy subscriptions for shopify.app.toml**, replace its placeholder endpoint and verify an actual subscription and delivery in your test app. [Public distribution guide](https://switchboard-oauth-fieldguide.ayush-agarwal542904.chatgpt.site/#/guide/shopify/public) |

## Read the evidence before handing off

| Label | How to use it |
| --- | --- |
| **Tested** | Read the exact observation and its limit. For example, Slack’s unauthenticated token check returned HTTP 200 with `ok: false`. Inspecting the response body established how that check fails. An authenticated workspace is still needed to verify message delivery. |
| **Documented** | Open the linked reference and match its conditions to your client type, scope and audience. Provider documentation can support a setup step before anyone has completed it with a customer. |
| **Unverified** | Identify the missing observation. A gated dashboard, reachable homepage or untried merchant install can leave an open question for the developer or account owner. |

Switchboard researches public sources and prepares material for the handoff. The developer configures the client, the pilot user consents, the customer admin handles local install policy where applicable, and the provider decides external review. The setup notes record exactly how far the sample checks went. [Field notes and corrections](./field-notes.md)

## Share and troubleshoot

| If this happens | What to do |
| --- | --- |
| A teammate needs your reviewed scenario | Choose **Share guide** after selecting the use case. A `#/guide/` link opens that branch of the library. The library can be updated over time. |
| A teammate needs the findings you saw today | Share the `#/snapshot/` link. It carries a dated copy of the research in the part after the hash. Anyone holding the link can forward or edit that content. Check the cited pages when acting on a sensitive requirement. Use **New lookup** for another investigation. |
| An older snapshot has no **OAuth client** choices | Use **New lookup** with a public provider name or documentation URL. If the new result also shows one route, inspect its evidence before choosing a different registration path. |
| A link opens an error or an unavailable scenario | Recopy the entire link, including the hash. When a known provider’s scenario is unavailable, choose one of the offered use cases. Only the selected route should open. If clipboard access fails, select the visible **Guide link** and copy it manually. |
| A snapshot link asks for a browser with gzip support | Open the full link in a current browser that supports gzip decompression, or ask the sender for the copied handoff or worksheet and its source links. |
| An app name is ambiguous or the guide says **OAuth unconfirmed** | Supply the official HTTPS developer documentation in the guide when prompted. Some partially sourced guides put **Research an official provider document** under **Evidence**. If the only instructions sit in a partner portal, ask its owner for the registration requirements. |
| The guide identifies API keys or machine-to-machine authentication | Read the cited authentication method and check whether it can serve the customer’s intended action. For per-user consent, ask the provider for its external developer OAuth policy. |
| The lookup fails or an upstream page is unavailable | Use **Retry lookup** after a failed request, or **Cancel** to leave an in-progress request. A direct link to the public authorization or integration guide gives a subsequent lookup a more specific starting point. |

A handoff is ready when the next person can name the customer action, identify who controls the next step, and open the source supporting it. An authenticated connection or provider approval still requires a real account and the relevant owner.
