import model from "./research-weights.json" with { type: "json" };

const features = model.features.map(({ pattern, weight }) => ({ pattern: new RegExp(pattern, "i"), weight }));

// Scores reflect usefulness for the first-customer setup task. Source authority
// and factual verification belong to the caller, not to this classifier.
export function rankEvidence(candidates) {
  if (!Array.isArray(candidates)) return [];
  const seen = new Set();
  const result = [];
  for (const value of candidates.slice(0, 256)) {
    if (typeof value !== "string") continue;
    const text = value.trim();
    if (!text || text.length > 1600 || seen.has(text)) continue;
    seen.add(text);
    let margin = model.bias;
    for (const { pattern, weight } of features) {
      if (pattern.test(text)) margin += weight;
    }
    result.push({ text, score: 1 / (1 + Math.exp(-margin)) });
  }
  return result.sort((first, second) => second.score - first.score);
}
