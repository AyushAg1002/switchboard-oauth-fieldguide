import { research } from "./research.mjs";
import { synthesizeGuide } from "./synthesis.mjs";

const headers = { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const encoder = new TextEncoder();
const event = value => encoder.encode(JSON.stringify(value) + "\n");
const fail = (message, status) => new Response(event({type:"error", message}), {status,headers});

async function readQuery(request) {
  if (!(request.headers.get("content-type") || "").toLowerCase().includes("application/json")) return null;
  if (Number(request.headers.get("content-length")) > 2048) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 2048) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    const input = JSON.parse(await new Blob(chunks).text());
    const value = input?.query;
    const clientMode = input?.clientMode ?? "managed";
    return typeof value === "string" && value.trim().length > 0 && value.trim().length <= 240 && ["managed", "own"].includes(clientMode)
      ? { query: value.trim(), clientMode }
      : null;
  } catch { return null; } finally { reader.releaseLock(); }
}

// Requests for the same provider join one running lookup. A closed tab only drops its subscription.
export function createResearchHandler({lookup=research, synthesize=synthesizeGuide, clock=Date.now}={}) {
  const running = new Map();
  const recent = new Map();
  const lifetime = 4 * 60 * 60 * 1000;
  function clean() {
    for (const [key,item] of recent) if (clock()-item.at > lifetime) recent.delete(key);
    while (recent.size > 64) recent.delete(recent.keys().next().value);
  }
  return async function handle(request, env={}) {
    if (request.method !== "POST") return new Response("Use POST.",{status:405,headers:{Allow:"POST"}});
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) return fail("Open Switchboard to start a lookup.",403);
    const input = await readQuery(request);
    if (!input) return fail("Enter an app name or a public website, up to 240 characters, and choose a valid client route.",400);
    const {query, clientMode} = input;
    // URL paths may be case-sensitive. Preserve them in the cache key.
    const key = clientMode + "\n" + (/[/:.?]/.test(query) ? query : query.toLowerCase());
    clean();
    const cached = recent.get(key);
    if (cached) return new Response(new Blob([event({type:"progress",message:"Opening the recent research for this provider"}),event({type:"result",guide:cached.guide})]),{headers});
    if (!running.has(key) && running.size>=4) return fail("Four providers are being researched. Try again in a moment.",429);
    let job = running.get(key);
    if (job && job.listeners.size >= 32) return fail("This provider is receiving many requests. Try again shortly.",429);
    const isNew = !job;
    if (isNew) { job = {listeners:new Set(),last:null}; running.set(key,job); }
    let listener;
    const stream = new ReadableStream({
      start(controller) {
        listener = (data,done=false) => {
          try { controller.enqueue(event(data)); if (done) controller.close(); } catch { job.listeners.delete(listener); }
        };
        job.listeners.add(listener);
        if (job.last) listener(job.last);
      },
      cancel() { job.listeners.delete(listener); }
    });
    function broadcast(data,done=false) {
      for (const send of job.listeners) send(data,done);
      if (done) job.listeners.clear();
      else job.last=data;
    }
    if (isNew) {
      const onProgress = message => broadcast({type:"progress",message});
      void (async () => {
        try {
          let guide = await lookup(query,{onProgress,clientMode});
          // Only trusted operator-side configuration can enable model calls.
          if (env.FIELDGUIDE_AZURE_KEY && env.FIELDGUIDE_AZURE_ENDPOINT && env.reserveModelCall && await env.reserveModelCall()) {
            onProgress("Reviewing the evidence and ordering the next actions");
            guide = await synthesize(guide,{endpoint:env.FIELDGUIDE_AZURE_ENDPOINT,key:env.FIELDGUIDE_AZURE_KEY,model:env.FIELDGUIDE_AZURE_MODEL || "gpt-6.2-sol",onReport:env.onModelReport});
          }
          if (guide.evidence.some(item=>item.status==="Documented" || item.status==="Tested")) {
            recent.set(key,{at:clock(),guide});
            clean();
          }
          broadcast({type:"result",guide},true);
        } catch (error) {
          const validation = error instanceof Error && /Enter an app name/.test(error.message);
          broadcast({type:"error",message:validation?error.message:"The provider could not be researched just now. Try its public developer documentation URL."},true);
        } finally { running.delete(key); }
      })();
    }
    return new Response(stream,{headers});
  };
}
