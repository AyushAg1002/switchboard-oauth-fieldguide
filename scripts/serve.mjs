import "./build.mjs";
import http from "node:http";
import { Readable } from "node:stream";
const {default:worker} = await import("../dist/server/index.js");

const port=Number(process.env.PORT)||4173;
const host=process.env.HOST || "127.0.0.1";
const configuredLimit=Number(process.env.FIELDGUIDE_CALL_LIMIT ?? 8);
const limit=Number.isFinite(configuredLimit)?Math.max(0,Math.min(40,Math.floor(configuredLimit))):0;
let calls=0;
const env={
  FIELDGUIDE_AZURE_ENDPOINT:process.env.FIELDGUIDE_AZURE_ENDPOINT,
  FIELDGUIDE_AZURE_KEY:process.env.FIELDGUIDE_AZURE_KEY,
  FIELDGUIDE_AZURE_MODEL:process.env.FIELDGUIDE_AZURE_MODEL,
  reserveModelCall: ()=> calls<limit && (++calls > 0),
  onModelReport: ({status,model,usage})=>console.info("Azure review",status,model,usage?.total_tokens ?? ""),
};
const server=http.createServer(async (req,res)=>{
  try {
    const url=new URL(req.url,"http://"+req.headers.host);
    const init={method:req.method,headers:req.headers};
    if (!["GET","HEAD"].includes(req.method)) Object.assign(init,{body:Readable.toWeb(req),duplex:"half"});
    const result=await worker.fetch(new Request(url,init),env);
    res.writeHead(result.status,Object.fromEntries(result.headers));
    if (!result.body) return res.end();
    const reader=result.body.getReader();
    res.on("close",()=>{void reader.cancel().catch(()=>{});});
    while (!res.destroyed) { const {done,value}=await reader.read(); if(done)break; res.write(value); }
    res.end();
  } catch { if(!res.headersSent) res.writeHead(500); res.end(); }
});
server.listen(port,host,()=>console.log("Switchboard is ready at http://"+host+":"+port));
