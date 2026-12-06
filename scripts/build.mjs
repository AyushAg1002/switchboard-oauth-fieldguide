import { build } from "esbuild";
import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root=fileURLToPath(new URL("../",import.meta.url));
const dist=path.join(root,"dist");
const assets={};
function asset(url,type,content,binary=false) {
  const data=Buffer.from(content);
  assets[url]={type,body:binary?data.toString("base64"):data.toString("utf8"),binary};
}
const web=await build({
  absWorkingDir:root, entryPoints:["app/entry.tsx"], bundle:true, minify:true,
  jsx:"automatic", target:"es2020", format:"esm", outdir:"web", write:false,
  define:{"process.env.NODE_ENV":'"production"'}, external:["/fonts/*"],
  legalComments:"inline",
});
const urls={};
for (const file of web.outputFiles) {
  const ext=path.extname(file.path).slice(1);
  if (!["css","js"].includes(ext)) continue;
  const hash=createHash("sha256").update(file.contents).digest("hex").slice(0,12);
  const url="/assets/switchboard-"+hash+"."+ext;
  urls[ext]=url;
  asset(url,ext==="js"?"text/javascript; charset=utf-8":"text/css; charset=utf-8",file.contents);
}
const mime={".svg":"image/svg+xml",".ttf":"font/ttf",".woff2":"font/woff2",".txt":"text/plain; charset=utf-8",".png":"image/png",".webp":"image/webp"};
async function publicAssets(dir,prefix) {
  for (const f of await readdir(dir,{withFileTypes:true})) {
    const disk=path.join(dir,f.name);
    const url=prefix+"/"+f.name;
    if (f.isDirectory()) await publicAssets(disk,url);
    else { const ext=path.extname(disk); if(mime[ext]) asset(url,mime[ext],await readFile(disk),[".ttf",".woff2",".png",".webp"].includes(ext)); }
  }
}
await publicAssets(path.join(root,"public"),"");
asset("/", "text/html; charset=utf-8", '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#262542"><meta name="description" content="Find the right OAuth setup, approval requirements and next step for an integration. Research any app or open a reviewed field guide."><title>Switchboard · OAuth field guide</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="'+urls.css+'"></head><body><div id="root"></div><noscript>Enable JavaScript to research a provider. Public integration documentation is available at <a href="https://docs.composio.dev/toolkits/managed-auth">Composio</a>.</noscript><script type="module" src="'+urls.js+'"></script></body></html>');
if (process.argv.includes("--vercel")) {
  const output = path.join(dist, "vercel");
  for (const [url, file] of Object.entries(assets)) {
    const target = path.join(output, url === "/" ? "index.html" : url.slice(1));
    await mkdir(path.dirname(target), {recursive:true});
    await writeFile(target, file.body, file.binary ? "base64" : "utf8");
  }
  console.log("Built Switchboard static assets for Vercel.");
} else {
  await mkdir(path.join(dist,"server"),{recursive:true});
  await mkdir(path.join(dist,".openai"),{recursive:true});
  await cp(path.join(root,".openai/hosting.json"),path.join(dist,".openai/hosting.json"));
  await build({absWorkingDir:root,entryPoints:["worker/index.mjs"],bundle:true,format:"esm",target:"es2022",minify:true,platform:"browser",
    outfile:path.join(dist,"server/index.js"),plugins:[{name:"switchboard-assets",setup(b) {
      b.onResolve({filter:/^switchboard-assets$/},()=>({path:"assets",namespace:"switchboard"}));
      b.onLoad({filter:/.*/,namespace:"switchboard"},()=>({contents:"export default "+JSON.stringify(assets),loader:"js"}));
    }}]});
  await writeFile(path.join(dist,"package.json"),'{"type":"module"}\n');
  console.log("Built Switchboard for deployment ("+Object.keys(assets).length+" bundled assets).");
}
