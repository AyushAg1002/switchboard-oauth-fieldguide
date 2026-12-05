// Each source ID used by an instruction resolves to the evidence on that guide.
const asOf = "2026-12-05";
const callback = "https://backend.composio.dev/api/v1/auth-apps/add";
const scopePrefix = "https://www.googleapis.com/auth/";

export const examples = [
  {
    id: "slack", name: "Slack", domain: "slack.com", category: "Messaging",
    description: "Choose a Slack app that can send or listen.",
    options: [{ id: "post", label: "Post a weekly update" }, { id: "listen", label: "Listen for new messages" }],
    defaultOption: "post",
  },
  {
    id: "google-drive", name: "Google Drive", domain: "drive.google.com", category: "File storage",
    description: "Work out how much of a customer's Drive you need.",
    options: [{ id: "selected", label: "Open selected files" }, { id: "all", label: "Search the whole Drive" }],
    defaultOption: "selected",
  },
  {
    id: "shopify", name: "Shopify", domain: "shopify.com", category: "Commerce",
    description: "Install for one merchant or launch in the App Store.",
    options: [{ id: "single", label: "Install for one merchant" }, { id: "public", label: "List a public app" }],
    defaultOption: "single",
  },
];

function source(id, title, url, detail, status = "Documented") {
  return { id, title, url, detail, status };
}

const sources = {
  managed: source("managed", "Composio · Managed OAuth directory", "https://docs.composio.dev/toolkits/managed-auth", "Composio maintains a shared registration. Each user still grants access. The Slack comparison lists the four unsupported message triggers."),
  slack: source("slack", "Composio · Slack toolkit", "https://docs.composio.dev/toolkits/slack", "The Slack toolkit acts as the connecting user. The Slackbot toolkit is the separate option for a bot identity."),
  slackConfig: source("slackConfig", "Composio · Selecting a managed Slack app", "https://docs.composio.dev/docs/migration-guide/slack-legacy-to-standard", "Look up the managed app ID on the Slack toolkit. A different managed app needs a new auth config and fresh user consent."),
  ownConfig: source("ownConfig", "Composio · Registering your own client", "https://docs.composio.dev/docs/migration-guide/managed-to-own-app", "Create a separate auth config, match its callback in the provider, and test a new connection. A user who previously authorized the managed app must consent again."),
  slackDistribution: source("slackDistribution", "Slack · Distribution to other workspaces", "https://docs.slack.dev/app-management/distribution/", "Slack supports unlisted distribution for an early external pilot and recommends Marketplace submission for commercial distribution. Workspace installation policy still applies."),
  slackReview: source("slackReview", "Slack · Marketplace eligibility and review", "https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide/", "Slack's checklist calls for testing on at least 10 active workspaces. Its current estimates distinguish preliminary feedback from functional review of a new submission."),
  slackIngress: source("slackIngress", "Composio · Event setup for your own Slack client", "https://docs.composio.dev/docs/setting-up-triggers/custom-oauth-webhooks", "Trigger types that require endpoint setup use a project-specific webhook URL. Slack's Event Subscriptions request URL is separate from its OAuth redirect URL."),
  toolkitApi: source("toolkitApi", "Composio · Managed-app lookup", "https://docs.composio.dev/reference/api-reference/toolkits/getToolkitsBySlug", "The v3.1 Slack toolkit endpoint returned HTTP 401 without a key. The documented response distinguishes available user-token scopes from bot scopes. The example query was checked against that response shape.", "Tested"),
  slackPolicy: source("slackPolicy", "Slack · Workspace app requests", "https://slack.com/help/articles/360024269514-Manage-app-requests-for-your-workspace", "Workspace owners can require approval before an app is installed and can appoint app managers to review requests."),
  channelEvent: source("channelEvent", "Slack · Public-channel message event", "https://docs.slack.dev/reference/events/message.channels", "Slack lists channels:history for its public-channel message event."),
  slackAuth: source("slackAuth", "Slack · Token preflight", "https://slack.com/api/auth.test", "A request without a token returned HTTP 200 with ok=false and error=not_authed. Check the result body when validating a connection.", "Tested"),
  slackIdentity: source("slackIdentity", "Slack · Workspace and member identity", "https://docs.slack.dev/reference/methods/auth.test/", "A successful auth.test response identifies the Slack workspace and member using team_id and user_id. Compare them with the customer’s intended Slack account."),
  drive: source("drive", "Google · Drive scopes and eligibility", "https://developers.google.com/workspace/drive/api/guides/api-specific-auth", "drive.file grants access to individual files. drive.readonly is restricted. Google also lists the types of applications eligible for restricted access."),
  driveToolkit: source("driveToolkit", "Composio · Google Drive setup", "https://docs.composio.dev/toolkits/googledrive", "The default config requests full Drive access plus email. The guide documents the Google and Composio fields for an app you own."),
  picker: source("picker", "Google · Picker project number", "https://developers.google.com/workspace/drive/picker/reference/picker.pickerbuilder.setappid", "Google Picker requires setAppId with the Cloud project number when using drive.file."),
  pickerSetup: source("pickerSetup", "Google · Web Picker setup", "https://developers.google.com/workspace/drive/picker/guides/web-picker", "Google's example supplies a restricted API key, the user's OAuth access token and the project number. Website-restricted keys must allow the app's origin and the Google-hosted Picker iframe."),
  browserOAuth: source("browserOAuth", "Google · Browser access-token flow", "https://developers.google.com/identity/oauth2/web/guides/use-token-model", "Google Identity Services can ask the user for consent and supply a short-lived access token to the web page through the token client's callback."),
  branding: source("branding", "Google · Public brand verification", "https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification", "An external, published client that shows a name or logo needs brand verification. Manual review typically takes 2–3 business days."),
  verify: source("verify", "Google · Restricted-scope verification", "https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification", "Verification may take several weeks. Restricted data handled through a server can require annual independent assessment. Eligible testing and internal-use cases have exceptions."),
  driveAPI: source("driveAPI", "Google · Live Drive API discovery", "https://www.googleapis.com/discovery/v1/apis/drive/v3/rest", "Fetched the API schema and checked files.get and files.list. Both list drive.file and drive.readonly. Calling the same method does not give the two scopes the same file visibility.", "Tested"),
  driveContent: source("driveContent", "Google · Download file contents", "https://developers.google.com/workspace/drive/api/guides/manage-downloads", "For an uploaded plain-text file, files.get with alt=media returns contents. A metadata response or Picker file ID cannot validate the content read."),
  priorGrant: source("priorGrant", "Google · Previously granted scopes", "https://developers.google.com/identity/protocols/oauth2/web-server#incrementalAuth", "With incremental authorization, previously granted scopes for the same project can be combined. A test account with an old broad Drive grant can invalidate the per-file experiment."),
  googleGate: source("googleGate", "Google Cloud · Auth Platform entry point", "https://console.cloud.google.com/auth/overview", "Opening the console without cookies reached Google's sign-in page. Creating a client needs a signed-in developer with project access.", "Tested"),
  shopToolkit: source("shopToolkit", "Composio · Shopify setup", "https://docs.composio.dev/toolkits/shopify", "The authentication table requires your own OAuth client. The setup guide gives the callback, release step and permanent store subdomain."),
  distribution: source("distribution", "Shopify · Distribution methods", "https://shopify.dev/docs/apps/launch/distribution/select-distribution-method", "Custom and public distribution serve different merchants. Once confirmed, the choice is permanent for that app."),
  allowlist: source("allowlist", "Shopify · Admin API IP allowlist", "https://shopify.dev/docs/apps/build/dev-dashboard/ip-allowlist", "Public installs and new custom installations outside the app owner's organization require an IP allowlist. Development-preview requests on development stores bypass enforcement."),
  egress: source("egress", "Composio · Outbound IP addresses", "https://docs.composio.dev/docs/security/outbound-ips", "Composio Cloud publishes four outbound addresses. A self-hosted deployment uses its own network. Check the current list at configuration time."),
  review: source("review", "Shopify · App Store review", "https://shopify.dev/docs/apps/launch/app-store-review/review-process", "Reviewers check the app and listing and may request changes. The review-process page gives no guaranteed turnaround for a specific app."),
  storeRules: source("storeRules", "Shopify · Public app and installation rules", "https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements", "Sections 2.2–2.4 cover GraphQL, Shopify-initiated installation, immediate OAuth, the return to the app and expiring offline tokens."),
  privacyHooks: source("privacyHooks", "Shopify · Mandatory privacy webhooks", "https://shopify.dev/docs/apps/build/compliance/privacy-law-compliance", "App Store submissions need verified handlers for the three data-request and deletion topics, including apps that do not store personal data."),
  tomlCheck: source("tomlCheck", "Field test · Privacy subscription fragment", "https://github.com/AyushAg1002/switchboard-oauth-fieldguide/blob/HEAD/docs/field-notes.md#where-the-setup-attempts-stopped", "Parsed the guide's TOML locally and recovered all three required topics and the placeholder HTTPS URI. Actual subscription and delivery still need a Shopify app.", "Tested"),
  registration: source("registration", "Shopify · App Store registration", "https://shopify.dev/docs/apps/launch/distribution/revenue-share", "Shopify lists a one-time US$19 registration fee per Partner account, with a waiver for eligible accounts. A single-merchant custom app does not require App Store registration."),
  dashboard: source("dashboard", "Shopify · Dev Dashboard checkpoint", "https://dev.shopify.com/dashboard", "The public dashboard returned HTTP 406 to a scripted request. The private registration and install screens are documented by the providers and were not exercised.", "Unverified"),
};

function action(title, owner, body, sourceIds, url) {
  return { title, owner, body, sourceIds, ...(url ? { url } : {}) };
}

function blocker(title, body, sourceIds) {
  return { title, body, sourceIds };
}

const slackDashboard = "https://dashboard.composio.dev/";
const cloudConsole = "https://console.cloud.google.com/auth/overview";
const shopDashboard = "https://dev.shopify.com/dashboard";

function slackGuide(listen) {
  const variant = listen ? "Legacy" : "Standard";
  const userScope = listen ? "channels:history" : "chat:write";
  const next = listen
    ? action("Choose the Legacy managed app", "Developer", "Run the lookup below and match its ID to Legacy in Composio's migration guide. Set that managed_app_id when creating the auth config. Legacy receives SLACK_CHANNEL_MESSAGE_RECEIVED.", ["managed", "slackConfig", "toolkitApi"], sources.slackConfig.url)
    : action("Choose the Standard managed app", "Developer", "Run the lookup below and match its ID to Standard in Composio's migration guide. Pass that managed_app_id on the new auth config. Omitting it selects Legacy in the documented flow.", ["managed", "slackConfig", "toolkitApi"], sources.slackConfig.url);

  return {
    routeLabel: "Managed OAuth · " + variant,
    summary: listen
      ? "For an agent that acts on new public-channel messages, use Composio's Legacy Slack app. Check the customer's install policy. If you need a branded client, the blockers below cover registration and event setup."
      : "For a scheduled update sent as the connected Slack user, use Composio's Standard app. If the consent screen must carry your own name or you need a different scope, use the registration path below.",
    difficulty: listen ? "Moderate" : "Low",
    effort: listen ? "30–60 min estimated" : "15–30 min estimated",
    wait: "Customer policy dependent",
    next,
    steps: [
      action("Check the sender and permissions", "Agent", listen
        ? "Check that Legacy offers channels:history for incoming public-channel messages. Add chat:write if your workflow replies. Use one channel the pilot user can access."
        : "Prepare chat:write for the posting user and the target channel ID. If the message must come from a named bot, start with the Slackbot toolkit instead.", listen ? ["slack", "slackConfig", "channelEvent"] : ["slack", "slackConfig"]),
      action("Connect one customer workspace", "Developer + customer", "The developer generates a Connect Link for this customer's user ID and auth config. The customer opens it, chooses the workspace and reviews permissions. A workspace app manager may need to approve the request.", ["managed", "slackConfig", "slackPolicy"], slackDashboard),
      action("Verify the pilot's Slack identity", "Developer", "Run Composio's SLACK_TEST_AUTH on the exact connection the agent will use. Check ok=true and match team_id and user_id to the customer's Slack workspace and member IDs. If either differs, select or reconnect the intended account before the pilot.", ["slack", "slackIdentity", "slackAuth"], sources.slackIdentity.url),
      action(listen ? "Deliver one real channel event" : "Send one test to a pilot channel", "Developer",
        listen ? "Enable the channel-message trigger on this connection. Ask a customer to post in a participating public channel and verify your handler receives it before enabling automated replies."
          : "Use the new connection to post a short update in a channel the user can access. Have the customer check the sender. Inspect Slack's ok field as well as the HTTP response.", ["managed", "slack", "slackAuth"]),
    ],
    blockers: [
      blocker(listen ? "The customer only allows approved apps" : "Slack asks for workspace approval", listen
        ? "Legacy lacks Slack Marketplace approval. Ask the workspace owner whether they permit it. If they decline, scope a customer-approved Slack app or remove the message trigger from the pilot."
        : "Slack's approval of Standard does not grant access to a particular workspace. Give the workspace owner the requested scopes and the channel use case.", ["managed", "slackPolicy"]),
      blocker(listen ? "The trigger stays silent" : "An existing user is still on Legacy", listen
        ? "Check which auth config owns the connection. Standard cannot receive this trigger. Switching managed apps means creating a new config and asking the user to reconnect."
        : "Leave their existing connection working during migration. Create a new Standard config and have that user reconnect before switching their workflow.", ["managed", "slackConfig"]),
      blocker("Your branding or permission set requires your own app", "In Slack's Your Apps, create an app from scratch in the owning workspace. Open OAuth & Permissions, add the exact Composio callback under Redirect URLs and set the required User Token Scopes. Copy the client ID and secret from Basic Information into a new Composio Slack auth config using Your Own Credentials. Test one Connect Link before asking existing users to reconnect.", ["slack", "ownConfig"]),
      ...(listen ? [blocker("Your own app connects, but its events never arrive", "Check the trigger's requires_webhook_endpoint_setup flag. When required, create the Composio event endpoint for your Slack client and configure its signing secret and app-level token with authorizations:read. Then save the returned webhook_url in Slack Event Subscriptions as the Request URL. The OAuth callback belongs under Redirect URLs.", ["slackIngress", "slack"])] : []),
      blocker("Your own app needs customers beyond its creating workspace", "For an early external pilot, open Slack's Manage Distribution and enable unlisted distribution. The customer must still permit the install. For a commercial Marketplace listing, Slack asks for at least 10 active workspaces. It currently quotes up to 10 business days for preliminary feedback and up to 10 weeks for functional review of a new submission. Check the estimate in app settings before promising a date.", ["slackDistribution", "slackReview", "slackPolicy"]),
    ],
    artifact: {
      title: "Inspect Slack grants for " + variant,
      text: [
        "# Requires curl, jq and your COMPOSIO_API_KEY environment variable.",
        '# Match the returned ID to ' + variant + ' in the linked guide. Look for ' + userScope + ' in user_scopes.',
        'curl -fsS -H "x-api-key: $COMPOSIO_API_KEY" https://backend.composio.dev/api/v3.1/toolkits/slack |',
        "  jq '.composio_managed_auth[] | {id: .managed_app_id, default: .is_default, user_scopes: (.user_scopes.available // [])}'",
      ].join("\n"),
    },
    evidence: ["managed", "slackConfig", "toolkitApi", "slack", "ownConfig", "slackDistribution", "slackReview", ...(listen ? ["channelEvent", "slackIngress"] : []), "slackPolicy", "slackIdentity", "slackAuth"],
    openQuestions: listen
      ? ["Will the pilot workspace approve Legacy, and will its lower rate limits accommodate the expected traffic?"]
      : ["Can the pilot user install the app and post in the chosen channel?"],
  };
}

function driveGuide(all) {
  const scope = scopePrefix + (all ? "drive.readonly" : "drive.file");
  const next = all
    ? action("Check eligibility before promising whole-Drive search", "Developer", "Google permits local backup or sync, productivity or education with a primary user interface, and reporting or security about file sharing or access. Identify the fit and explain why a picker would miss the feature. If none fits, pilot selected files.", ["drive", "verify"], sources.drive.url)
    : action("Create a project for the file picker", "Developer", "Choose a Google Cloud project you control. Enable the Drive and Google Picker APIs, record the project number and create a web OAuth client. If it serves an AI agent, decide on Google's agent-client setting at creation. It cannot be changed later.", ["driveToolkit", "pickerSetup", "googleGate"], cloudConsole);

  return {
    routeLabel: all ? "Custom OAuth · Restricted scope" : "Custom OAuth · File picker",
    summary: all
      ? "To read content across a customer's accessible Drive, use drive.readonly with a client you own. Test with named accounts while preparing the separate public verification."
      : "Let the customer choose which files to share. The drive.file scope allows changes to those files, so keep a read-only feature's tools read-only. Composio's default requests full Drive access plus email.",
    difficulty: all ? "High" : "Moderate",
    effort: all ? "2–4 hours estimated for a test client" : "45–90 min estimated for a test client",
    wait: all ? "Several weeks possible for public review" : "Test users can start · manual branding 2–3 business days",
    next,
    steps: [
      action("Prepare Google consent for the test account", "Developer", (all ? "Enable the Drive API in your project. " : "Use the project with Drive and Picker enabled. ") + "In Google Auth Platform, configure Branding and Audience. For external testing add the named user, then declare " + scope + " under Data Access.", ["drive", "driveToolkit", "googleGate"], cloudConsole),
      action("Create the Web application client", "Developer", "Open Google Auth Platform, then Clients and Create client. Choose Web application. Under Authorized redirect URIs add the exact URI from the Composio form. Its default is " + callback + ". " + (all ? "" : "Add the Picker page's origin separately under Authorized JavaScript origins. ") + "Copy the client ID and secret before closing the creation dialog.", all ? ["driveToolkit", "ownConfig", "googleGate"] : ["driveToolkit", "ownConfig", "pickerSetup", "googleGate"], cloudConsole),
      action("Match the Composio grant to the Google client", "Developer", "In Composio Auth Configs, create Google Drive OAuth 2.0 with Your Own Credentials. Enter the client ID and secret privately and match the scope URL. Generate a Connect Link for the tester. An existing managed connection needs fresh consent on this client.", ["driveToolkit", "ownConfig"], slackDashboard),
      all
        ? action("Test the whole-Drive query", "Developer + test user", "Have the named tester consent. Search for a known, unpicked text file they own and verify its exact contents through their connection. Record that result as a pilot outcome.", ["driveToolkit", "driveAPI", "driveContent"])
        : action("Open Picker with a short-lived user token", "Developer + customer", "On a user click, have Google Identity Services request drive.file for the same client and named account used in Composio. Pass its access token to Picker with the project number and restricted browser key. Run the two-file content check below through the customer's Composio connection.", ["browserOAuth", "pickerSetup", "picker", "driveContent", "driveAPI"], sources.pickerSetup.url),
      ...(all ? [action("Publish branding before requesting data-access review", "Developer + Google", "Complete and publish the production project's branding. Then open Verification Center, justify drive.readonly and provide an unlisted demo showing consent and the feature that uses the scope. Describe where the data goes. Track Google's data-access decision separately from the test account's consent.", ["verify", "branding"], sources.verify.url)] : []),
    ],
    blockers: [
      blocker(all ? "Public review would outlast the pilot" : "The picker opens but the file is inaccessible", all
        ? "Stay in Testing with explicitly named users while preparing verification. Google generally expires these test grants after seven days. If selected files can deliver the feature, switch to drive.file and test that narrower design."
        : "Check that the Picker uses the OAuth client's project number and that the selected file was shared with this app. A file ID pasted from another source is not a per-file grant.", all ? ["verify", "driveToolkit", "drive"] : ["picker", "drive"]),
      blocker(all ? "Server-side processing increases the review work" : "The consent screen still asks for the whole Drive", all
        ? "When restricted data passes through or is stored on your servers, Google's independent security assessment can apply annually. Map each processor before choosing the production launch date."
        : "Check the session's auth config. Composio's default requests full Drive, and Google's incremental authorization can combine older grants to the same project. Bind the scoped config and repeat with a fresh named tester who has never granted broader access.", all ? ["drive", "verify"] : ["driveToolkit", "priorGrant"]),
      ...(!all ? [blocker("Publishing with your own name or logo", "The named-user pilot can run in Testing. For a published external client, Google verifies the displayed brand. It may finish automatically or go to manual review. The drive.file scope does not trigger restricted-scope review.", ["branding", "drive"])] : []),
    ],
    artifact: {
      title: all ? "Restricted-access review brief" : "Private-file acceptance test",
      text: all
        ? "Drive scope: " + scope + "\nWhy a file picker cannot serve this feature: [describe one operation]\nFiles the agent reads: [content or metadata]\nData sent to each server or processor: [list]\nTest user: [named pilot account]\nPublished branding status: [record from the project]\nUnlisted demo: show consent and the scoped feature in use\nVerification Center data-access status: [record separately from pilot result]"
        : "Scope: " + scope + "\nOAuth web client: add your Picker origin to Authorized JavaScript origins and the Composio callback to Authorized redirect URIs.\nBrowser API key: restrict to your origin, https://docs.google.com/* and the Picker API.\nPicker: setAppId(project number), setDeveloperKey(restricted key), setOAuthToken(user access token).\n1. Upload two private .txt files with distinct contents in a fresh test account, outside your app. Neither file's contents should be readable through the connection.\n2. Select only A in Picker. Through the same user's Composio connection, read A by ID with files.get and alt=media. Compare its exact text.\n3. Repeat that read for B. The user should still be able to open B in Drive while the connection cannot read its contents.",
    },
    evidence: all ? ["drive", "driveToolkit", "ownConfig", "verify", "branding", "driveContent", "driveAPI", "googleGate"] : ["drive", "driveToolkit", "ownConfig", "pickerSetup", "browserOAuth", "picker", "branding", "priorGrant", "driveContent", "driveAPI", "googleGate"],
    openQuestions: all
      ? ["Will Google accept this product's use of a restricted scope, and which assessment applies to its actual data flow?"]
      : ["Does selecting A in the browser grant that same customer's scoped Composio connection access to A alone? The cross-connection file read still needs a signed-in test."],
  };
}

function shopifyGuide(isPublic) {
  const next = isPublic
    ? action("Prepare the Partner app and dev store", "Developer", "Select the Partner organization and dev store for this pilot. Prepare the app URL, exact OAuth callback, read_products scope and every network that will call the Admin API. Configure them before attempting the Shopify-initiated installation.", ["distribution", "storeRules", "allowlist"], shopDashboard)
    : action("Confirm the merchant before choosing Custom", "Developer + merchant", "Get the merchant's permanent myshopify.com domain. Choose custom distribution only for a single merchant or eligible stores in one Plus organization. If you intend to serve unrelated merchants with this registration, use public distribution.", ["distribution", "shopToolkit"], sources.distribution.url);

  return {
    routeLabel: isPublic ? "Custom OAuth · Public distribution" : "Custom OAuth · Merchant install",
    summary: isPublic
      ? "Register your own client and test the install from Shopify before submitting for App Store review. A successful connection created from a typed shop domain does not prove the public install works. Limited-visibility listings also go through review."
      : "Bring your own Shopify client and give one merchant a custom install link. This route can skip App Store listing review, but you need a valid IP allowlist for a new installation outside your organization.",
    difficulty: isPublic ? "High" : "Moderate",
    effort: isPublic ? "Half a day estimated once install and webhooks work" : "45–90 min estimated",
    wait: isPublic ? "Shopify review · timing unpublished here" : "Merchant approval and install",
    next,
    steps: [
      action("Prepare the version and OAuth credentials", "Developer", isPublic
        ? "Create the Partner app in Dev Dashboard. Configure and release its version with your app URL, the exact Shopify-initiated OAuth callback and read_products. Get the client ID and secret from Settings and configure the developer-owned client privately. Verify that the connector can bind the shop without another domain prompt."
        : "In Dev Dashboard, create the app and configure its version. Enter the app URL, select only the required scopes and add Composio's redirect URI. Release the version. In Settings, copy the client ID and secret privately into Composio Auth Configs, Shopify, OAuth2, Your Own Credentials.", isPublic ? ["shopToolkit", "storeRules"] : ["shopToolkit"], isPublic ? sources.storeRules.url : sources.shopToolkit.url),
      action("Set the app's allowed outbound addresses", "Developer", "In the Dev Dashboard open Settings, then IP allowlist. Use Composio's current egress IPs if Composio Cloud calls the Admin API, and add your backend's egress if it also calls the API. Use Test against recent traffic before enforcing. Development-preview requests on development stores bypass enforcement, so verify a server-side Admin API read from the actual connection outside dev preview.", ["allowlist", "egress"], sources.egress.url),
      ...(isPublic ? [
        action("Install from Shopify on the dev store", "Developer + test merchant", "Begin on Shopify, authenticate immediately and return the merchant to the app. Verify the app opens for the shop that initiated the install. Shopify prohibits asking the merchant to type a shop domain during public setup.", ["storeRules"], sources.storeRules.url),
        action("Test the public app requirements", "Developer", "Read one product through the GraphQL Admin API. For a background job, test the expiring offline token and its renewal. Implement and verify the three required privacy webhooks in the TOML below before submission.", ["storeRules", "privacyHooks", "tomlCheck"], sources.privacyHooks.url),
      ] : []),
      isPublic
        ? action("Submit the listing and reviewer instructions", "Developer + Shopify", "Confirm Public distribution and complete App Store registration. Shopify lists a one-time US$19 fee per Partner account unless waived. Give the reviewer the Shopify install entry point and one feature they can try on a dev store.", ["distribution", "registration", "review", "storeRules"], sources.review.url)
        : action("Hand the install link to the store owner", "Developer + merchant", "The developer confirms Custom distribution and generates the store's install link. The owner installs and grants the scopes. Connect the permanent store subdomain in Composio, check for an Active connection and try one permitted read.", ["distribution", "shopToolkit"], sources.distribution.url),
    ],
    blockers: [
      blocker("There is no Distribution card", "Check which organization owns the app. The Distribution card is for Partner-owned apps. Store-owned apps use the Installs card. Confirm ownership and audience before choosing a method.", ["distribution"]),
      blocker(isPublic ? "The listing is limited to a private link" : "A custom domain fails during connection", isPublic
        ? "Shopify applies its public-app requirements to limited-visibility listings too. Give the reviewer a reproducible install and one working feature. Their review can include another round of changes."
        : "Enter the subdomain from the store's permanent myshopify.com address. If installation succeeds but an Admin API request returns 403, check the app's allowlist against the network that sent the request.", isPublic ? ["review"] : ["shopToolkit", "allowlist", "egress"]),
    ],
    artifact: isPublic
      ? {
        title: "Privacy subscriptions for shopify.app.toml",
        text: [
          "# Append to the app's existing webhook config and keep its API version.",
          "# Replace app.example.com with your live handler. Verify actual delivery separately.",
          "[[webhooks.subscriptions]]",
          'compliance_topics = ["customers/data_request", "customers/redact", "shop/redact"]',
          'uri = "https://app.example.com/webhooks/privacy"',
        ].join("\n"),
      }
      : {
        title: "One-merchant setup card",
        text: "Distribution: Custom (confirm merchant first)\nExample pilot operation: read one product\nScope for this example: read_products\nDefault Composio redirect URI: " + callback + "\nApp setting: allowlist the current Composio Cloud egress addresses\nStore input: use the permanent subdomain only\nMerchant sign-off: installed and connected account shows Active",
      },
    evidence: ["shopToolkit", "distribution", "allowlist", "egress", ...(isPublic ? ["storeRules", "privacyHooks", "tomlCheck", "registration", "review"] : []), "dashboard"],
    openQuestions: isPublic
      ? ["Can the chosen connector complete a Shopify-initiated install and renew the merchant's offline token without manual domain entry? This handoff still needs an authenticated test."]
      : ["Will this app ever need to serve an unrelated merchant? Confirm before choosing distribution for this registration."],
  };
}

const byApp = {
  slack: (option) => slackGuide(option === "listen"),
  "google-drive": (option) => driveGuide(option === "all"),
  shopify: (option) => shopifyGuide(option === "public"),
};

export function getExample(id, option) {
  const entry = examples.find((item) => item.id === id);
  if (!entry) return null;
  const choice = option || entry.defaultOption;
  if (!entry.options.some((item) => item.id === choice)) return null;
  const data = byApp[entry.id](choice);
  return {
    id: entry.id, name: entry.name, domain: entry.domain, mode: "reviewed", asOf,
    ...data, evidence: data.evidence.map((key) => sources[key]),
  };
}
