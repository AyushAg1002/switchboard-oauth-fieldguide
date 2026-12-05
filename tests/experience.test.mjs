import assert from "node:assert/strict";
import { test } from "node:test";
import { examples, getExample } from "../core/examples.mjs";
import { guideLink, readGuideLink, isGuide } from "../core/sharing.mjs";
import { createResearchHandler } from "../core/research-service.mjs";

const base = "https://switchboard.example/";
const live = { ...getExample("slack","listen"), id:"sample", mode:"live", name:"Sample", domain:"sample.org" };
const request = (query,origin) => new Request(base+"api/research",{method:"POST",headers:{"Content-Type":"application/json",...(origin?{Origin:origin}:{})},body:JSON.stringify({query})});
const events = async r=>(await r.text()).trim().split("\n").map(s=>JSON.parse(s));

test("all six reviewed decisions, citations and scenario links are usable",async()=>{
  for (const app of examples) for(const {id} of app.options) {
    const g=getExample(app.id,id);
    assert(isGuide(g),app.id+"/"+id);
    const evidence=new Set(g.evidence.map(e=>e.id));
    for(const item of [g.next,...g.steps,...g.blockers]) for(const ref of item.sourceIds) assert(evidence.has(ref),ref);
    assert.deepEqual(await readGuideLink(await guideLink(g,id,base)),{id:app.id,option:id});
  }
});
test("a live snapshot opens on a fresh client without fetching or sharing input queries",async()=>{
  const url=await guideLink(live,null,base+"?tracking=secret");
  assert(!url.includes("?"));
  assert.deepEqual(await readGuideLink(url),{guide:live});
  await assert.rejects(readGuideLink(base+"#/snapshot/1/gz/not-valid-gzip"));
});
test("shared snapshots reject unsafe links, oversized data and malformed structure",async()=>{
  assert(!isGuide({...live,next:{...live.next,url:"javascript:alert(1)"}}));
  assert(!isGuide({...live,evidence:[{...live.evidence[0],url:"https://user:password@example.org"}]}));
  await assert.rejects(readGuideLink(base+"#/snapshot/1/json/"+btoa("{}")));
  const bomb=await new Response(new Blob(["a".repeat(65000)]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
  await assert.rejects(readGuideLink(base+"#/snapshot/1/gz/"+Buffer.from(bomb).toString("base64url")));
});
test("live clients can share a pending lookup and a later request reuses its documented result",async()=>{
  let release,started;
  const gate=new Promise(resolve=>{release=resolve;});
  const ready=new Promise(resolve=>{started=resolve;});
  let count=0,charges=0;
  const handler=createResearchHandler({lookup:async(q,{onProgress})=>{count++;onProgress("Checking docs");started();await gate;return live;},synthesize:async g=>g});
  const env={FIELDGUIDE_AZURE_ENDPOINT:"https://unit.openai.azure.com",FIELDGUIDE_AZURE_KEY:"fake",reserveModelCall:()=>++charges<=1};
  const first=await handler(request("sample"),env);await ready;
  const second=await handler(request("Sample"),env);await first.body.cancel();release();
  const rows=await events(second);assert.equal(rows[0].type,"progress");assert.deepEqual(rows.at(-1).guide,live);
  assert.deepEqual((await events(await handler(request("sample"),env))).at(-1).guide,live);assert.equal(count,1);assert.equal(charges,1);
});
test("input limits, cross-site requests and unavailable sources preserve a recoverable outcome",async()=>{
  let run=0;
  const handler=createResearchHandler({lookup:async()=>{run++;throw Error("network");}});
  assert.equal((await handler(request("x".repeat(241)))).status,400);
  assert.equal((await handler(request("sample","https://other.example"))).status,403);
  assert.equal((await handler(new Request(base+"api/research"))).status,405);
  assert.equal((await events(await handler(request("sample")))).at(-1).type,"error");
  assert.equal(run,1);
});
test("managed and developer-owned lookups use separate cache entries",async()=>{
  const seen=[];
  const handler=createResearchHandler({lookup:async(q,{clientMode})=>{seen.push(clientMode);return {...live,routeLabel:clientMode};}});
  const make=clientMode=>new Request(base+"api/research",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:"sample",clientMode})});
  assert.equal((await events(await handler(make("managed")))).at(-1).guide.routeLabel,"managed");
  assert.equal((await events(await handler(make("own")))).at(-1).guide.routeLabel,"own");
  assert.equal((await events(await handler(make("managed")))).at(-1).guide.routeLabel,"managed");
  assert.deepEqual(seen,["managed","own"]);
  assert.equal((await handler(make("other"))).status,400);
});
