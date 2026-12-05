import test from "node:test";
import assert from "node:assert/strict";
import { rankEvidence } from "../core/evidence-ranker.mjs";

test("a held-out eligibility gate outranks an OAuth definition and navigation", () => {
  const gate = "A developer must have a Strava subscription before they can create an API application.";
  const rows = rankEvidence([
    "OAuth allows applications to request authorization from athletes.",
    "See other topics in the authentication and registration documentation.", gate,
  ]);
  assert.equal(rows[0].text, gate);
  assert.ok(rows[0].score > 0.5);
  assert.ok(rows.every(item => Number.isFinite(item.score) && item.score > 0 && item.score < 1));
});

test("returns only original, unique sentences in stable order for tied scores", () => {
  const a = "Alpha.";
  const b = "Bravo.";
  assert.deepEqual(rankEvidence([null, a, b, " ", a, 3, "a".repeat(1601)]).map(x => x.text), [a, b]);
  assert.deepEqual(rankEvidence(undefined), []);
});
