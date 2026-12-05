const MAX_TEXT = 60_000;
const MAX_ENCODED = 34_000;
const slug = /^[a-z0-9][a-z0-9-]{0,79}$/;

function string(v, max = 3500) { return typeof v === "string" && v.length <= max; }
function list(v, max, accepts) { return Array.isArray(v) && v.length <= max && v.every(accepts); }
function https(v) {
  if (!string(v, 2048)) return false;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && !u.username && !u.password && (!u.port || u.port === "443");
  } catch { return false; }
}
function cited(v) {
  return v && string(v.title) && string(v.body) && list(v.sourceIds, 36, id => string(id, 100));
}
function action(v) { return cited(v) && string(v.owner, 160) && (!v.url || https(v.url)); }

// Shared fragments are untrusted input, including records opened without a server roundtrip.
export function isGuide(g) {
  return !!g && ["reviewed", "live"].includes(g.mode) && string(g.id, 160) &&
    ["name","domain","routeLabel","summary","difficulty","effort","wait"].every(k => string(g[k])) &&
    /^\d{4}-\d{2}-\d{2}$/.test(g.asOf) && action(g.next) && list(g.steps, 25, action) &&
    list(g.blockers, 18, cited) && list(g.openQuestions, 18, q => string(q)) &&
    list(g.evidence, 36, v => v && string(v.id, 100) && string(v.title) && https(v.url) &&
      (!v.detail || string(v.detail)) && ["Tested","Documented","Unverified"].includes(v.status)) &&
    (!g.artifact || (string(g.artifact.title) && string(g.artifact.text, 16_000))) &&
    (!g.lookup || (g.mode === "live" && typeof g.lookup.query === "string" && /^[a-z0-9_]{1,80}$/.test(g.lookup.query) &&
      ["managed", "own"].includes(g.lookup.clientMode) && Array.isArray(g.lookup.availableClientModes) &&
      g.lookup.availableClientModes.length === 2 && g.lookup.availableClientModes.includes("managed") && g.lookup.availableClientModes.includes("own")));
}

async function boundedRead(stream, maximum) {
  const reader = stream.getReader();
  const pieces = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maximum) { await reader.cancel(); throw Error("This guide exceeds the sharing limit."); }
      pieces.push(value);
    }
  } finally { reader.releaseLock(); }
  const out = new Uint8Array(size);
  let offset = 0;
  for (const piece of pieces) { out.set(piece, offset); offset += piece.length; }
  return out;
}

export async function guideLink(guide, option, address = globalThis.location.href) {
  const url = new URL(address);
  url.search = "";
  if (guide.mode === "reviewed" && slug.test(guide.id) && slug.test(option || "")) {
    url.hash = "/guide/" + guide.id + "/" + option;
    return url.href;
  }
  if (!isGuide(guide) || guide.mode !== "live") throw Error("This guide could not be shared.");
  let bytes = new TextEncoder().encode(JSON.stringify(guide));
  if (bytes.length > MAX_TEXT) throw Error("This guide is too large to share.");
  let format = "json";
  if (typeof CompressionStream === "function" && typeof DecompressionStream === "function") {
    bytes = await boundedRead(new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip")), MAX_ENCODED * 3 / 4);
    format = "gz";
  }
  const content = btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  if (content.length > MAX_ENCODED) throw Error("This guide is too large to share.");
  url.hash = "/snapshot/1/" + format + "/" + content;
  return url.href;
}

export async function readGuideLink(address = globalThis.location.href) {
  const hash = new URL(address).hash.slice(1);
  const p = hash.split("/");
  if (p.length === 4 && p[1] === "guide" && slug.test(p[2]) && slug.test(p[3])) return { id: p[2], option: p[3] };
  if (!hash.startsWith("/snapshot/")) return null;
  if (p.length !== 5 || p[2] !== "1" || !["gz","json"].includes(p[3]) || !p[4] ||
      p[4].length > MAX_ENCODED || !/^[\w-]+$/.test(p[4])) throw Error("Invalid shared guide.");
  let bytes = Uint8Array.from(atob(p[4].replace(/-/g,"+").replace(/_/g,"/")), c => c.charCodeAt(0));
  if (p[3] === "gz") {
    if (typeof DecompressionStream !== "function") throw Error("Open this guide in a browser with gzip support.");
    bytes = await boundedRead(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")), MAX_TEXT);
  }
  const guide = JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
  if (!isGuide(guide) || guide.mode !== "live") throw Error("Invalid shared guide.");
  return { guide };
}
