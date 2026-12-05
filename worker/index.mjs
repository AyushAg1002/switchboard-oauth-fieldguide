import assets from "switchboard-assets";
import { createResearchHandler } from "../core/research-service.mjs";

const research = createResearchHandler();
const policy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'";

export default { async fetch(request, env = {}) {
  const path = new URL(request.url).pathname;
  if (path === "/api/research") return research(request,env);
  if (!["GET","HEAD"].includes(request.method)) return new Response("Method not allowed.",{status:405,headers:{Allow:"GET, HEAD"}});
  const file = Object.hasOwn(assets,path) ? assets[path] : null;
  if (!file) return new Response("Page not found.",{status:404});
  const headers = {"Content-Type":file.type,"Cache-Control":path==="/"?"no-cache":path.startsWith("/assets/")?"public, max-age=31536000, immutable":"public, max-age=86400","X-Content-Type-Options":"nosniff","Referrer-Policy":"strict-origin-when-cross-origin","Content-Security-Policy":policy};
  const data = request.method === "HEAD" ? null : file.binary ? Uint8Array.from(atob(file.body),c=>c.charCodeAt(0)) : file.body;
  return new Response(data,{headers});
}};
