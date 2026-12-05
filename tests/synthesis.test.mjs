import test from "node:test";
import assert from "node:assert/strict";
import { synthesizeGuide } from "../core/synthesis.mjs";

const endpoint = "https://development-resource.services.ai.azure.com/openai/v1";
const key = "test-fixture";
const step = (title, sourceIds) => ({ title, body: title, owner: "Developer", sourceIds });
const scopeStep = step("Choose an access scope", ["provider"]);
const registrationStep = step("Register the client", ["provider"]);
const testStep = step("Exercise one test account", []);
const genericBlocker = { title: "Distribution", body: "Check public launch requirements.", sourceIds: ["provider"] };
const accountBlocker = { title: "Partner account", body: "A partner account is required.", sourceIds: ["provider"] };
const draft = {
  id: "example", name: "Example", mode: "live", routeLabel: "Provider OAuth",
  summary: "Pilot in a customer's workspace", asOf: "2026-12-05", difficulty: "Unpublished",
  effort: "Planning estimate", wait: "Unknown",
  next: registrationStep, steps: [registrationStep, scopeStep, testStep], blockers: [genericBlocker, accountBlocker],
  evidence: [{ id: "provider", title: "Official setup", url: "https://example.com/docs", status: "Documented", detail: "Choose a scope before registration." }],
  openQuestions: ["How long is public review?"],
  artifact: { title: "Checklist", text: "Internal note excluded from the model request" },
};
const usage = { prompt_tokens: 240, completion_tokens: 45, total_tokens: 285 };
const good = { next: 1, steps: [1, 0], blockers: [1, 0] };
function reply(edit, { finish = "stop" } = {}) {
  return Response.json({
    choices: [{ finish_reason: finish, message: { content: typeof edit === "string" ? edit : JSON.stringify(edit) } }],
    usage: { ...usage, unrelated_private_field: "omitted" },
  });
}

test("ranks original records and never takes new guide text from the model", async () => {
  let report;
  const result = await synthesizeGuide(draft, { endpoint, key, onReport: value => { report = value; }, fetcher: async (url, init) => {
    assert.equal(url, endpoint + "/chat/completions");
    assert.equal(init.redirect, "manual");
    assert.equal(init.credentials, "omit");
    assert.equal(init.headers["api-key"], key);
    const body = JSON.parse(init.body);
    assert.equal(body.response_format.type, "json_object");
    assert.ok(body.max_completion_tokens <= 640);
    const prompt = body.messages.at(-1).content;
    assert.ok(!prompt.includes(draft.artifact.text));
    assert.deepEqual(JSON.parse(prompt).steps.map(s => s.id), [0, 1]);
    assert.ok(!prompt.includes("https://"));
    return reply(good);
  } });
  assert.equal(result.next, scopeStep);
  assert.deepEqual(result.steps, [scopeStep, registrationStep, testStep]);
  assert.deepEqual(result.blockers, [accountBlocker, genericBlocker]);
  assert.equal(result.evidence, draft.evidence);
  assert.equal(result.wait, draft.wait);
  assert.equal(result.artifact, draft.artifact);
  assert.equal(draft.next, registrationStep);
  assert.deepEqual(report, { status: "applied", model: "gpt-6.2-sol", usage });
});

test("omitting an index cannot remove a handoff or blocker", async () => {
  const out = await synthesizeGuide(draft, { endpoint, key, fetcher: async () => reply({ next: 1, steps: [1], blockers: [] }) });
  assert.deepEqual(out.steps, [scopeStep, registrationStep, testStep]);
  assert.deepEqual(out.blockers, draft.blockers);
});

test("returns the original reference for an unchanged, valid ranking", async () => {
  let report;
  const out = await synthesizeGuide(draft, { endpoint, key, onReport: r => { report = r; },
    fetcher: async () => reply({ next: 0, steps: [0, 1], blockers: [0, 1] }) });
  assert.equal(out, draft);
  assert.equal(report.status, "unchanged");
});

test("malformed, invented, duplicate and unsourced selections are rejected", async () => {
  for (const edit of [
    { ...good, summary: "New unverified requirement" }, { ...good, steps: [1, 7] },
    { ...good, next: 2, steps: [2] }, { ...good, blockers: [1, 1] },
    { ...good, next: 0 }, { ...good, blockers: ["1"] }, "{", null,
  ]) {
    let report;
    const result = await synthesizeGuide(draft, { endpoint, key, fetcher: async () => reply(edit), onReport: r => { report = r; } });
    assert.equal(result, draft);
    assert.equal(report.status, "fallback");
    assert.deepEqual(report.usage, usage);
  }
});

test("uncertain research, curated guides, missing secrets and non-Azure origins do not invoke the model", async () => {
  let calls = 0;
  const fetcher = async () => { calls++; return reply(good); };
  for (const target of ["http://demo.openai.azure.com", "https://demo.openai.azure.com.evil.com", "https://demo.openai.azure.com:8443",
    "https://example.org", "https://user@demo.openai.azure.com", endpoint + "?token=1", endpoint + "/untrusted"]) {
    assert.equal(await synthesizeGuide(draft, { endpoint: target, key, fetcher }), draft);
  }
  for (const item of [{ ...draft, mode: "reviewed" }, { ...draft, evidence: [{ ...draft.evidence[0], status: "Unverified" }] }]) {
    assert.equal(await synthesizeGuide(item, { endpoint, key, fetcher }), item);
  }
  assert.equal(await synthesizeGuide(draft, { endpoint, fetcher }), draft);
  assert.equal(calls, 0);
});

test("timeout, throttling, redirects, incomplete and excessive responses preserve the guide", async () => {
  const fetchers = [
    async () => new Response(null, { status: 302, headers: { location: "https://example.org" } }),
    async () => new Response(null, { status: 429 }),
    async () => reply(good, { finish: "length" }),
    async () => new Response("x".repeat(27000)),
    async (_, {signal}) => new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("timeout")))),
  ];
  for (const fetcher of fetchers) {
    assert.equal(await synthesizeGuide(draft, { endpoint, key, fetcher, timeoutMs: 10 }), draft);
  }
});
