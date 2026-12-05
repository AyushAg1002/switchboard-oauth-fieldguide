# Using Switchboard for a first customer pilot

Start with one action your customer wants an agent to take. “Send our weekly update to Slack” and “respond when someone posts in a channel” need different connection plans. Switchboard helps you choose a route, identify the next person who can move it forward, and give that person the same guide. You can explore it while signed out. [Open Switchboard](https://switchboard-oauth-fieldguide.ayush-agarwal542904.chatgpt.site)

## Find a route and act on it

1. Enter the app name or its public website in **App name or website** and select **Find guide**. The **Guide library** also opens reviewed examples for Slack, Google Drive and Shopify. In a reviewed guide, use the **Use case** buttons to choose your customer's job.
2. Read **Next action** and its owner. A **Managed OAuth** route uses a provider client that Composio maintains. When live research supports both paths, **OAuth client** offers **Use Composio’s client** and **Register my own client**. Selecting a different path researches its setup. You can keep reading the current guide or cancel while the check runs. One registered client can serve multiple users. Each user still authorizes their own connection.
3. Read **Hands-on effort** and **External wait** separately before giving anyone a date. The reviewed estimates assume access to the relevant accounts and project permissions. A customer admin’s install policy can hold up a short configuration task. A provider’s public distribution review is a separate wait.
4. Open the suggested step or use **In this guide** to reach **Setup material** when available. A reviewed example offers **Copy** for its command, configuration fragment or acceptance test. Live guides can offer an editable **Handoff draft** or **Registration draft** prefilled with the next action, owner and relevant sources. Add a nonsecret pilot action or test result and use **Copy handoff** or **Copy worksheet**. Draft edits stay in the open guide. Its shared link opens the sourced version.
5. Before handing off, inspect at least one numbered citation and **Open questions**. Give your teammate the guide, the action they own and the observation that would make the pilot ready. For a Slack listener, that might be the first real channel event arriving after the workspace admin approves the install.

On desktop, **In this guide** is the section list on the left. On a phone it is a selector above **Next action**. Both jump to a section. The **Use case** buttons near the app name change the scenario. **New lookup** returns the cursor to the search field.

## Walk through an unfamiliar app

Try Notion first, then repeat the exercise with an app of your choice outside the three reviewed examples.

1. From the home page or **New lookup**, enter `https://developers.notion.com/docs/authorization` and select **Find guide**. **Try Notion** starts the same request in one click. Watch the activity beneath the search field. A recently documented result can be reused for up to four hours on the same running service instance.
2. Look for **Research guide**, then read the route, the next action and its owner. In a signed-out check on December 5, 2026, this URL produced **Managed OAuth**, **Start a managed Notion connection** and **Developer**. The service consults public sources, so compare the current findings with the linked evidence.
3. Select **Lookup activity** to revisit the progress messages received in this browser, including a cache message if a recent result was reused. To verify an instruction, select its numbered citation and then the title in that evidence row. In the December 5 check, the two documented entries were *Notion authentication in Composio* and *How managed OAuth works*. They supported the managed route. Native provider approval requirements still warranted a separate check.
4. Select **Share guide**, then **Copy link**. Open the complete URL in a private window or another browser. Confirm **Shared snapshot**, the research date, the same next action and the same sources. In the mobile check, the snapshot opened without another research request. For a technical check, open the browser network panel before loading the link and filter for `/api/research`.
5. For a second app, decide whether the sources establish how an **external developer** gets an OAuth client. A sign-in page for the provider’s own customers answers a different question. If the guide cannot establish the route, give it a public developer or partner documentation URL using **Research URL**.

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
| A link opens an error or an unavailable scenario | Recopy the entire link, including the hash. When a known provider’s scenario is unavailable, choose one of the offered use cases. Only the selected route should open. If clipboard access fails, select the visible **Guide link** and copy it manually. |
| An app name is ambiguous or the guide says **OAuth unconfirmed** | Supply the official HTTPS developer documentation in the guide when prompted. Some partially sourced guides put **Research an official provider document** under **Evidence**. If the only instructions sit in a partner portal, ask its owner for the registration requirements. |
| The guide identifies API keys or machine-to-machine authentication | Read the cited authentication method and check whether it can serve the customer’s intended action. For per-user consent, ask the provider for its external developer OAuth policy. |
| The lookup fails or an upstream page is unavailable | Use **Retry lookup** after a failed request, or **Cancel** to leave an in-progress request. A direct link to the public authorization or integration guide gives a subsequent lookup a more specific starting point. |

A handoff is ready when the next person can name the customer action, identify who controls the next step, and open the source supporting it. An authenticated connection or provider approval still requires a real account and the relevant owner.
