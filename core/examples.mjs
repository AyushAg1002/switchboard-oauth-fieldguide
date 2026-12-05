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
  slackPolicy: source("slackPolicy", "Slack · Workspace app requests", "https://slack.com/help/articles/360024269514-Manage-app-requests-for-your-workspace", "Workspace owners can require approval before an app is installed and can appoint app managers to review requests."),
  channelEvent: source("channelEvent", "Slack · Public-channel message event", "https://docs.slack.dev/reference/events/message.channels", "Slack lists channels:history for its public-channel message event."),
  slackAuth: source("slackAuth", "Slack · Token preflight", "https://slack.com/api/auth.test", "A request without a token returned HTTP 200 with ok=false and error=not_authed. Check the result body when validating a connection.", "Tested"),
  drive: source("drive", "Google · Drive scopes and eligibility", "https://developers.google.com/workspace/drive/api/guides/api-specific-auth", "drive.file grants access to individual files. drive.readonly is restricted. Google also lists the types of applications eligible for restricted access."),
  driveToolkit: source("driveToolkit", "Composio · Google Drive setup", "https://docs.composio.dev/toolkits/googledrive", "The default config requests full Drive access plus email. The guide documents the Google and Composio fields for an app you own."),
  picker: source("picker", "Google · Picker project number", "https://developers.google.com/workspace/drive/picker/reference/picker.pickerbuilder.setappid", "Google Picker requires setAppId with the Cloud project number when using drive.file."),
  pickerSetup: source("pickerSetup", "Google · Web Picker setup", "https://developers.google.com/workspace/drive/picker/guides/web-picker", "Google's example supplies a restricted API key, the user's OAuth access token and the project number. Website-restricted keys must allow the app's origin and the Google-hosted Picker iframe."),
  branding: source("branding", "Google · Public brand verification", "https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification", "An external, published client that shows a name or logo needs brand verification. Manual review typically takes 2–3 business days."),
  verify: source("verify", "Google · Restricted-scope verification", "https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification", "Verification may take several weeks. Restricted data handled through a server can require annual independent assessment. Eligible testing and internal-use cases have exceptions."),
  driveAPI: source("driveAPI", "Google · Live Drive API discovery", "https://www.googleapis.com/discovery/v1/apis/drive/v3/rest", "Fetched the API schema and checked files.get and files.list. Both list drive.file and drive.readonly. Calling the same method does not give the two scopes the same file visibility.", "Tested"),
  googleGate: source("googleGate", "Google Cloud · Auth Platform entry point", "https://console.cloud.google.com/auth/overview", "Opening the console without cookies reached Google's sign-in page. Creating a client needs a signed-in developer with project access.", "Tested"),
  shopToolkit: source("shopToolkit", "Composio · Shopify setup", "https://docs.composio.dev/toolkits/shopify", "The authentication table requires your own OAuth client. The setup guide gives the callback, release step and permanent store subdomain."),
  distribution: source("distribution", "Shopify · Distribution methods", "https://shopify.dev/docs/apps/launch/distribution/select-distribution-method", "Custom and public distribution serve different merchants. Once confirmed, the choice is permanent for that app."),
  allowlist: source("allowlist", "Shopify · Admin API IP allowlist", "https://shopify.dev/docs/apps/build/dev-dashboard/ip-allowlist", "Public installs and new custom installations outside the app owner's organization require an IP allowlist. Shopify explains how to test the permitted network."),
  egress: source("egress", "Composio · Outbound IP addresses", "https://docs.composio.dev/docs/security/outbound-ips", "Composio Cloud publishes four outbound addresses. A self-hosted deployment uses its own network. Check the current list at configuration time."),
  review: source("review", "Shopify · App Store review", "https://shopify.dev/docs/apps/launch/app-store-review/review-process", "Reviewers check the app and listing and may request changes. The review-process page gives no guaranteed turnaround for a specific app."),
  storeRules: source("storeRules", "Shopify · Public app and installation rules", "https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements", "Sections 2.2–2.4 cover GraphQL, Shopify-initiated installation, immediate OAuth, the return to the app and expiring offline tokens."),
  privacyHooks: source("privacyHooks", "Shopify · Mandatory privacy webhooks", "https://shopify.dev/docs/apps/build/compliance/privacy-law-compliance", "App Store submissions need verified handlers for the three data-request and deletion topics, including apps that do not store personal data."),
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
  const next = listen
    ? action("Choose the Legacy managed app", "Developer", "In Composio, create a Slack managed auth config using the Legacy managed_app_id. It receives SLACK_CHANNEL_MESSAGE_RECEIVED, the event this workflow needs.", ["managed", "slackConfig"], sources.slackConfig.url)
    : action("Choose the Standard managed app", "Developer", "In Composio, create a Slack managed auth config and select Standard by its managed_app_id. Legacy remains the default in the documented flow.", ["managed", "slackConfig"], sources.slackConfig.url);

  return {
    routeLabel: "Managed OAuth · " + variant,
    summary: listen
      ? "For an agent that acts on new public-channel messages, use Composio's Legacy Slack app. Check your customer's install policy before promising a pilot."
      : "For a scheduled update sent as the connected Slack user, use Composio's Standard app. Your customer can connect without you registering an app with Slack.",
    difficulty: listen ? "Moderate" : "Low",
    effort: listen ? "30–60 min estimated" : "15–30 min estimated",
    wait: "Customer policy dependent",
    next,
    steps: [
      action("Check the sender and permissions", "Agent", listen
        ? "Check that Legacy offers channels:history for incoming public-channel messages. Add chat:write if your workflow replies. Use one channel the pilot user can access."
        : "Prepare chat:write for the posting user and the target channel ID. If the message must come from a named bot, start with the Slackbot toolkit instead.", listen ? ["slack", "slackConfig", "channelEvent"] : ["slack", "slackConfig"]),
      action("Connect one customer workspace", "Developer + customer", "The developer generates a Connect Link for this customer's user ID and auth config. The customer opens it, chooses the workspace and reviews permissions. A workspace app manager may need to approve the request.", ["managed", "slackConfig", "slackPolicy"], slackDashboard),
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
    ],
    artifact: {
      title: listen ? "Pilot event checklist" : "Posting configuration",
      text: listen
        ? "Toolkit: slack\nManaged app: Legacy\nEvent: SLACK_CHANNEL_MESSAGE_RECEIVED\nPermission to check: channels:history\nPilot: one public channel the user can access\nPass: one test message reaches the handler\nBefore rollout: confirm workspace approval and expected message volume"
        : "Toolkit: slack\nManaged app: Standard (look up its current managed_app_id)\nSender: connected workspace user\nPermission to check: chat:write\nPilot: one channel ID supplied by the customer\nPass: the update appears under the expected sender",
    },
    evidence: ["managed", "slackConfig", "slack", ...(listen ? ["channelEvent"] : []), "slackPolicy", "slackAuth"],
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
      action("Register the Google web client", "Developer", (all ? "Enable the Drive API in your project. " : "") + "Configure branding and audience, add a named test user if external, then add " + scope + " under Data Access. Create a Web application client and register the redirect URI shown in your Composio auth config.", ["drive", "driveToolkit", "googleGate"], cloudConsole),
      action("Match the Composio grant to the Google client", "Developer", "Create a Google Drive auth config with your own credentials. Enter the client ID and secret privately and set the same scope URL. Create a Connect Link for the test user. Reconnect after changing scopes.", ["driveToolkit"], slackDashboard),
      all
        ? action("Test the query, then prepare public review", "Developer", "Have the named test user consent. Check that search can read an existing file they can access. For an external public launch, assemble the scope justification, consent-flow demo and restricted-data handling description for Google's Verification Center.", ["driveToolkit", "driveAPI", "verify"], sources.verify.url)
        : action("Choose one file and read it back", "Developer + customer", "Give Web Picker the project number, a restricted browser API key and the customer's access token for this client. Read the selected file through the same customer's connection. Confirm that a pre-existing file never shared with this app remains inaccessible.", ["pickerSetup", "picker", "drive", "driveAPI"], sources.pickerSetup.url),
    ],
    blockers: [
      blocker(all ? "Public review would outlast the pilot" : "The picker opens but the file is inaccessible", all
        ? "Stay in Testing with explicitly named users while preparing verification. Google generally expires these test grants after seven days. If selected files can deliver the feature, switch to drive.file and test that narrower design."
        : "Check that the Picker uses the OAuth client's project number and that the selected file was shared with this app. A file ID pasted from another source is not a per-file grant.", all ? ["verify", "driveToolkit", "drive"] : ["picker", "drive"]),
      blocker(all ? "Server-side processing increases the review work" : "The consent screen still asks for the whole Drive", all
        ? "When restricted data passes through or is stored on your servers, Google's independent security assessment can apply annually. Map each processor before choosing the production launch date."
        : "Check which Composio auth config the session actually uses. Its default requests full Drive. Bind the scoped config, reconnect, and read the consent screen with a fresh test account.", all ? ["drive", "verify"] : ["driveToolkit"]),
      ...(!all ? [blocker("Publishing with your own name or logo", "The named-user pilot can run in Testing. For a published external client, Google verifies the displayed brand. It may finish automatically or go to manual review. The drive.file scope does not trigger restricted-scope review.", ["branding", "drive"])] : []),
    ],
    artifact: {
      title: all ? "Restricted-access review brief" : "Picker setup card",
      text: all
        ? "Drive scope: " + scope + "\nWhy a file picker cannot serve this feature: [describe one operation]\nFiles the agent reads: [content or metadata]\nData sent to each server or processor: [list]\nTest user: [named pilot account]\nDemo: consent, search, open a result, revoke access"
        : "Drive scope: " + scope + "\nPicker inputs: setAppId(project number), setDeveloperKey(restricted API key), setOAuthToken(user access token)\nWebsite key restrictions: your app origin and https://docs.google.com/*\nDefault Composio callback: " + callback + "\nExpected test: select one file, read its ID, then try an unselected file",
    },
    evidence: all ? ["drive", "driveToolkit", "verify", "driveAPI", "googleGate"] : ["drive", "driveToolkit", "pickerSetup", "picker", "branding", "driveAPI", "googleGate"],
    openQuestions: all
      ? ["Will Google accept this product's use of a restricted scope, and which assessment applies to its actual data flow?"]
      : ["Does the pilot work using only files the customer explicitly selects, including on a second connection?"],
  };
}

function shopifyGuide(isPublic) {
  const next = isPublic
    ? action("Build a Shopify-initiated test install", "Developer", "Create the app in your Partner organization and use a dev store. Start the install on Shopify, authenticate immediately and return the merchant to your app. Take the shop identity from that flow. Shopify prohibits asking a merchant to type their store domain during public setup.", ["distribution", "storeRules"], shopDashboard)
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
        ? "Configure the app URL, the exact OAuth callback for your Shopify-initiated flow, and read_products for this pilot. Keep the client secret server-side. Verify the connector can bind the authenticated shop without a second domain prompt."
        : "Create a version in the Dev Dashboard. Enter your app's URL, select just the scopes your tools need and add the redirect URI from Composio. Release the version, then copy its client ID and secret into a Shopify OAuth2 auth config in Composio.", isPublic ? ["shopToolkit", "storeRules"] : ["shopToolkit"], isPublic ? sources.storeRules.url : sources.shopToolkit.url),
      action("Set the app's allowed outbound addresses", "Developer", "In the Dev Dashboard open Settings, then IP allowlist. Use Composio's four current egress IPs if Composio Cloud calls the Admin API. Add your own egress if your backend also calls it. Test the list before enforcing it.", ["allowlist", "egress"], sources.egress.url),
      ...(isPublic ? [action("Test the public app requirements", "Developer", "Read one product through the GraphQL Admin API. For a background job, test the expiring offline token and its renewal. Implement and verify the three required privacy webhooks in the checklist below before submission.", ["storeRules", "privacyHooks"], sources.privacyHooks.url)] : []),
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
    artifact: {
      title: isPublic ? "Reviewer handoff checklist" : "One-merchant setup card",
      text: (isPublic ? "Distribution: Public (confirm after testing)" : "Distribution: Custom (confirm merchant first)") +
        "\nExample pilot operation: read one product\nScope for this example: read_products" +
        (isPublic ? "\nOAuth callback: register the exact callback for the Shopify-initiated flow" : "\nDefault Composio redirect URI: " + callback) +
        "\nApp setting: allowlist the current Composio Cloud egress addresses" +
        (isPublic ? "\nReviewer steps: begin on Shopify, consent, return to app UI, read one product with GraphQL\nPrivacy webhook topics: customers/data_request, customers/redact, shop/redact\nBackground jobs: verify offline-token renewal" : "\nStore input: use the permanent subdomain only\nMerchant sign-off: installed and connected account shows Active"),
    },
    evidence: ["shopToolkit", "distribution", "allowlist", "egress", ...(isPublic ? ["storeRules", "privacyHooks", "registration", "review"] : []), "dashboard"],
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
