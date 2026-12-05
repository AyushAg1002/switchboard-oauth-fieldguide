import {rankEvidence} from './evidence-ranker.mjs';

// Source discovery uses fixed egress destinations. Arbitrary provider sites are
// read through public document readers; this server never opens a socket to a submitted host.
const COMPOSIO = 'https://docs.composio.dev';
const READER = 'https://r.jina.ai/';
const BACKUP_READER = 'https://markdown.new/';
const WIKIDATA = 'https://www.wikidata.org/w/api.php';
const normalize = value => value.toLowerCase().replace(/[^a-z0-9]/g, '');
const invalid = () => new Error('Enter an app name or a public HTTPS website, such as linear.app.');
const unique = values => [...new Set(values.filter(Boolean))];

function publicUrl(value, base) {
  try {
    const u = new URL(value, base);
    if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password || u.port) return null;
    const h = u.hostname.toLowerCase();
    if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(h) ||
        /(?:^|\.)(?:localhost|local|internal|test|invalid|example|home|lan|onion)$/.test(h) ||
        /(?:^|\.)(?:nip\.io|sslip\.io|localtest\.me|lvh\.me|local\.gdomain\.com)$/.test(h)) return null;
    u.protocol = 'https:';
    u.search = ''; u.hash = '';
    return u;
  } catch { return null; }
}

function site(host) {
  const parts = host.toLowerCase().replace(/^www\./, '').split('.');
  const three = /(?:\.(?:co|com|gov|org|ac|net)\.[a-z]{2}|\.(?:github\.io|pages\.dev|workers\.dev|vercel\.app|netlify\.app|web\.app|azurewebsites\.net))$/.test('.' + parts.join('.'));
  return parts.slice(three ? -3 : -2).join('.');
}
function sameSite(a,b) { return site(a.hostname) === site(b.hostname); }
function inputIdentity(input) {
  if (typeof input !== 'string') throw invalid();
  const q = input.trim();
  if (!q || q.length > 240) throw invalid();
  if (/[.:/\\@?#]/.test(q) || /^localhost$/i.test(q)) {
    const u = publicUrl(/^[a-z]+:/i.test(q) ? q : 'https://' + q);
    if (!u) throw invalid();
    // A pasted product URL can contain a private document, user ID or invite.
    // Retain only public-looking documentation paths; root discovery still works.
    if (!/docs?|developers?|oauth|authenticat|integrations?|reference|guides?|\/api\b/i.test(u.hostname+u.pathname) ||
        /\/(?:callback|invite|account|reset|session|private)\b|[a-z0-9_-]{45,}/i.test(u.pathname)) u.pathname='/';
    const root = site(u.hostname);
    const slug = normalize(root.split('.')[0]);
    if (!slug) throw invalid();
    return { name:root, url:u, slug, explicit:true };
  }
  if (q.length > 75 || !/^[\p{L}\p{N}][\p{L}\p{N} +&'’()_-]*$/u.test(q) || !normalize(q)) throw invalid();
  return {name:q, slug:normalize(q), url:null, explicit:false};
}

function createReader(fetcher) {
  const start = Date.now();
  const visited = new Map();
  async function load(address, ms) {
    const remaining = Math.min(ms, 18500 - (Date.now() - start));
    if (remaining < 250) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), remaining);
    let stream;
    try {
      const response = await fetcher(address, {redirect:'manual',signal:controller.signal,headers:{
        accept:'text/markdown, text/html;q=0.9, application/json;q=0.8, */*;q=0.5',
        'user-agent':'OAuthFieldguide/1.0 (public documentation research)',
      }});
      if (!response.ok || !response.body) { await response.body?.cancel(); return null; }
      const decoder = new TextDecoder();
      stream = response.body.getReader();
      const byteLimit=address===COMPOSIO+'/toolkits.md'?230000:85000;
      let text = '', bytes = 0;
      while (bytes < byteLimit) {
        const {value, done} = await stream.read();
        if (done) break;
        const count = Math.min(value.byteLength, byteLimit - bytes);
        text += decoder.decode(value.subarray(0,count),{stream:true});
        bytes += count;
      }
      return text + decoder.decode();
    } catch { return null; }
    finally { clearTimeout(timer); if (stream) { try { await stream.cancel(); } catch {} } }
  }
  return (address, ms=4900) => {
    if (!visited.has(address)) {
      if (visited.size >= 26) return Promise.resolve(null);
      visited.set(address,load(address,ms));
    }
    return visited.get(address);
  };
}

const unescapeHtml = s => s.replace(/&amp;|&#38;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&nbsp;/gi,' ');
function plain(s='') {
  return unescapeHtml(s.replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/<[^>]{1,300}>/g,' ').replace(/[*_`#|]/g,' ').replace(/\s+/g,' ').trim());
}
function links(text,base) {
  const out = [];
  for (const match of (text || '').matchAll(/(?<!!)\[([^\]\n]{1,160})\]\(([^)\s]+)(?:\s+[^)]*)?\)|<a\b[^>]*?href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const url = publicUrl(unescapeHtml(match[2] || match[3]),base);
    if (url && !out.some(l=>l.url.href===url.href)) {
      const left=text.slice(Math.max(0,match.index-145),match.index).split('\n').pop();
      const right=text.slice(match.index+match[0].length,match.index+match[0].length+145).split('\n')[0];
      const title=plain(match[1] || match[4]);
      out.push({title,url,context:plain(left+' '+title+' '+right)});
    }
  }
  for (const [,raw] of (text || '').matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) {
    const url=publicUrl(unescapeHtml(raw),base);
    if (url && !out.some(l=>l.url.href===url.href)) out.push({title:url.pathname,url});
  }
  return out;
}

function identityCheck(markdown,slug) {
  const tools=markdown.split(/^## (?:Tools|Actions)\s*$/im)[1]?.split(/^## /m)[0];
  if (!tools) return '';
  for (const block of tools.split(/^### /m).slice(1)) {
    const title=block.split('\n',1)[0].trim();
    if (!/^(?:(?:get|retrieve|fetch) (?:the |my |your )?(?:(?:current(?:ly authenticated)?|authenticated|logged[- ]in) (?:user|account)(?: profile| information)?|(?:my |your )profile|me)|test auth(?:entication)?)$/i.test(title)) continue;
    const id=block.match(/^\*\*Slug:\*\*\s*`([A-Z0-9_]{2,120})`\s*$/m)?.[1];
    if (!id?.startsWith(slug.toUpperCase()+'_') || !/^#### Output\b/im.test(block)) continue;
    const inputs=block.split(/^#### Output\b/im)[0];
    if (/^\|[^\n]+\|\s*(?:yes|required|true)\s*\|/im.test(inputs) ||
        !/\b(?:authenticated|signed[- ]in|current(?:ly)?|verif(?:y|ies)|checks? (?:the )?auth)\b/i.test(inputs.split('\n').slice(1).join(' '))) continue;
    return id;
  }
  return '';
}

function toolkitRecord(markdown,slug) {
  if (!markdown) return null;
  const section = markdown.split(/^## (?:Tools|Actions|Triggers)\s*$/im)[0];
  const name = section.match(/^# (.+)$/m)?.[1]?.trim();
  const listed = section.match(/^-\s*\*\*Slug:\*\*\s*`?([\w-]+)/im)?.[1];
  const auth = section.match(/^-\s*\*\*Auth:\*\*\s*(.+)$/im)?.[1];
  if (!name || !auth || !listed || normalize(listed)!==normalize(slug)) return null;
  const managed = section.match(/^-\s*\*\*Composio-managed OAuth available\?\*\*\s*(yes|no|n\/a)\b/im)?.[1]?.toLowerCase() || '';
  const authTypes = auth.toUpperCase().split(/[,|\s]+/).filter(Boolean);
  const refs = links(section,COMPOSIO).filter(l => {
    const d=site(l.url.hostname);
    return d!=='composio.dev' && d!=='composio.io' && !/\.(?:png|jpg|svg|webp|gif)$/i.test(l.url.pathname);
  });
  // Some toolkits omit external links in their FAQ and only show the
  // provider's official host in action reference URLs (e.g. file URL fields).
  // Keep origins alone, and only accept an unambiguous exact brand match.
  const domains=unique([...(markdown.matchAll(/https?:\/\/([a-z0-9.-]+)(?=[:/?#\s`)"']|$)/gi))]
    .map(m=>publicUrl('https://'+m[1])).filter(Boolean).map(u=>site(u.hostname))
    .filter(host=>normalize(host.split('.')[0])===normalize(slug)));
  return {name,slug,authTypes,managed,section,refs,domains,identityAction:identityCheck(markdown,slug),url:COMPOSIO+'/toolkits/'+slug};
}

async function indexedToolkit(identity,read) {
  const query=identity.explicit?identity.slug:identity.name;
  const wanted=normalize(query);
  const edition=!identity.explicit && query.match(/^(.+?)\s+(online|desktop|cloud|enterprise)$/i);
  const base=edition?normalize(edition[1]):'';
  const index=await read(COMPOSIO+'/toolkits.md',3600);
  if (!index) return null;
  const rows=[];
  for (const [,name,slug,listed] of index.matchAll(/^\|\s*\[([^\]\n]+)\]\(\/toolkits\/([a-z0-9_-]+)\.md\)\s*\|\s*`([a-z0-9_-]+)`/gim)) {
    if (normalize(slug)!==normalize(listed)) continue;
    const exact=normalize(name)===wanted || normalize(slug)===wanted;
    if (exact || (base && normalize(name)===base)) rows.push({name,slug,exact});
  }
  const exact=rows.filter(row=>row.exact);
  const candidates=exact.length?exact:rows;
  if (candidates.length!==1) return null;
  const candidate=candidates[0], markdown=await read(COMPOSIO+'/toolkits/'+candidate.slug+'.md');
  const record=toolkitRecord(markdown,candidate.slug);
  if (!record || normalize(record.name)!==normalize(candidate.name)) return null;
  // An edition changes the integration. Require its full name in real
  // product prose rather than assuming that every edition shares a client.
  if (!candidate.exact) {
    const phrase=query.toLowerCase().replace(/\s+/g,' ');
    const prose=markdown.split('\n').filter(l=>l && !/^\s*(?:\||!|\[|#|---|\w+_url:)/.test(l));
    if (!prose.some(line=>(' '+plain(line).toLowerCase().replace(/[^\p{L}\p{N} ]/gu,' ')+' ').includes(' '+phrase+' '))) return null;
  }
  return record;
}

function priority(link) {
  const path=link.url.pathname.toLowerCase(), text=link.title.toLowerCase();
  if (specializedFlow(path+' '+text) || /\/(?:changelog|change-log|release-notes|whats-new)(?:\/|$)/.test(path)) return 0;
  if (/\/oauth\b|\/oauth2\b|oauth.?2.*authenticat|register.*oauth|oauth.*(?:client|application)/.test(path+' '+text)) return 100;
  if (/oauth|open.?authorization/.test(path+' '+text)) return 95;
  if (/authenticat|authorization|register.*app|create.*integrat/.test(path+' '+text)) return 80;
  if (/getting[-\s]+started|developer quickstart/.test(path+' '+text)) return 65;
  if (/llms\.txt/.test(path)) return 60;
  if (/\/en\/sitemap\.xml/.test(path)) return 58;
  if (/developer|(?:^|\.)docs\.|api documentation|integration doc|api settings/i.test(link.url.hostname+' '+text+' '+path)) return 55;
  return 0;
}
function ranked(refs,root) {
  return refs.filter(l=>!root || sameSite(l.url,root)).map((x,i)=>({...x,score:priority(x),i}))
    .filter(x=>x.score>0).sort((a,b)=>b.score-a.score || a.i-b.i);
}
function providerRoot(toolkit,slug) {
  const branded=(toolkit?.refs || []).filter(l=>normalize(site(l.url.hostname).split('.')[0])===slug);
  const candidate = ranked(branded).find(l=>/developer|docs/i.test(l.url.hostname) && priority(l)>=80) || branded[0];
  if (candidate) return new URL('https://'+site(candidate.url.hostname));
  if (toolkit?.domains.length===1) return new URL('https://'+toolkit.domains[0]);
  return null;
}

function specializedFlow(topic) {
  // The requested guide is for connecting an end user's account to the app.
  // A separate product surface or grant describes a different registration.
  return /(?:^|\/)(?:mcp|saml|sso|client-credentials|machine-to-machine|server-to-server)(?:[\s/._-]|$)|\b(?:model context protocol|enterprise.managed authorization|client credentials grant|machine.to.machine|server.to.server|SAML SSO)\b/i.test(topic);
}
async function identifyByName(name,read) {
  const key=normalize(name);
  const raw=await read(WIKIDATA+'?action=wbsearchentities&search='+encodeURIComponent(name)+'&language=en&limit=6&format=json',2600);
  try {
    const items=JSON.parse(raw).search.filter(x=>(normalize(x.label || '')===key ||
      (['label','alias'].includes(x.match?.type) && normalize(x.match.text || '')===key)) && /^Q\d+$/.test(x.id) &&
      /software|application|platform|company|service|website|developer|tool|system|network|project|product/i.test(x.description || '')).slice(0,3);
    if (!items.length) return null;
    const results=await Promise.all(items.map(x=>read(WIKIDATA+'?action=wbgetclaims&entity='+x.id+'&property=P856&format=json',2800)));
    const urls=results.map(text=>{ try {
      const claims=JSON.parse(text)?.claims?.P856 || [];
      const property=claims.find(c=>c.rank==='preferred') || claims.find(c=>c.rank!=='deprecated');
      return publicUrl(property?.mainsnak?.datavalue?.value);
    } catch { return null; }}).filter(Boolean);
    const hosts=unique(urls.map(u=>u.hostname.replace(/^www\./,'')));
    return hosts.length===1 ? urls[0] : null;
  } catch { return null; }
}

function usefulPage(url,text) {
  if (!text || /^(?:Title:\s*)?(?:Just a moment|Access denied|Page not found|403 Forbidden|404 Not Found)|^Warning:.*(?:403|404|429|blocked)/im.test(text.slice(0,500))) return null;
  const markdown=text.split(/Markdown Content:\s*/i).at(-1);
  const title=[text.match(/^Title:[ \t]*([^\n\r]+)/im)?.[1],markdown.match(/^#[ \t]+(.+)/m)?.[1],url.hostname+' documentation'].map(s=>plain(s)).find(Boolean).slice(0,110);
  const raw=markdown.replace(/`{3}[\s\S]*?`{3}/g,' ');
  // Navigation labels on a marketing page (e.g. "Sign in with Google") do
  // not establish that the provider issues OAuth clients to other developers.
  const paragraphs=raw.split('\n').map(s=>s.trim()).filter(s=>s && !s.startsWith('#') &&
    !/^(?:[-*]\s*)?\[[^\]]+\]\([^)]+\)\s*$/.test(s) && !/^(?:[-*]\s*)?(?:example:|for example[, :]|e\.g\.)/i.test(s));
  const content=plain(paragraphs.join('\n'));
  const oauth=/\bOAuth(?:\s*2(?:\.0)?)?\b/i.test(content);
  const flows=/authorization code|authorization endpoint|token endpoint|redirect (?:URI|URL)|callback URL|client (?:ID|identifier)|register (?:an? |your )?(?:OAuth |developer )?(?:app|client)|refresh token|access token endpoint/i.test(content);
  const docPath=/oauth|authenticat|authoriz|developer|reference|integrations?\/build|api\b/i.test(url.host+url.pathname+' '+title);
  const index=/\/(?:llms(?:-full)?\.txt|[^/]*sitemap[^/]*\.xml)$|\/(?:changelog|change-log|release-notes|whats-new)(?:\/|$)/i.test(url.pathname);
  const providerRole=/\b(?:act(?:ing|s)? as (?:an? |the )?OAuth2? provider|(?:our|the) [\w.-]+ API (?:supports|uses) OAuth|users? (?:can|may) authorize (?:your|the) (?:application|app))\b/i.test(content);
  const externalSignIn=/\/(?:social-login|social-identity-providers|external-identity-providers)(?:\/|$)/i.test(url.pathname) ||
    /\b(?:supports?|uses?)\s+(?:3rd|third)[- ]party authentication\s+(?:via|using)\b|\b(?:configur(?:e|ed)|register(?:ed)?)\s+(?:in|on|with)\s+(?:the |your |an? )?(?:3rd.party|third.party|external)\s+(?:authentication server|identity provider)\b/i.test(content);
  const incoming=oauth && externalSignIn && !providerRole && !index;
  return {url,title,raw,markdown,content,incoming,oauth:oauth&&flows&&(docPath || providerRole)&&!incoming&&!index&&!specializedFlow(url.pathname+' '+title)};
}
async function readProvider(u,read) {
  // Some policy sites put route exceptions in callouts omitted by a prose-only
  // rendition. Try the layout-preserving conversion first for those paths.
  const readers=[[READER,3400],[BACKUP_READER,4400]];
  if (/app[-_/]review|approval[-_/]process|quota[-_/]modes|distribut(?:e|ion)\//i.test(u.pathname)) readers.reverse();
  for (const [service,timeout] of readers) {
    const page=await read(service+u.href,timeout);
    if (!page) continue;
    const header=page.slice(0,1400).split(/Markdown Content:\s*/i)[0];
    const resolved=[...header.matchAll(/^(?:URL Source|Final URL):[ \t]*(https?:\/\/\S+)/gim)].map(m=>publicUrl(m[1]));
    if (resolved.some(actual=>!actual || !sameSite(u,actual))) continue;
    const parsed=usefulPage(u,page);
    if (parsed) return parsed;
  }
  return null;
}
async function publicPages(root,entry,toolkit,read) {
  if (!root) return [];
  const found=[], seen=new Set();
  async function wave(candidates) {
    const pending=[];
    for (const u of candidates) if (u && !seen.has(u.href)) { seen.add(u.href); pending.push(readProvider(u,read)); }
    const got=(await Promise.all(pending)).filter(Boolean);
    found.push(...got);
    return got;
  }
  const supplied=entry && entry.pathname!=='/' ? entry : null;
  const catalogue=ranked(toolkit?.refs || [],root);
  const first=unique([supplied?.href,catalogue[0]?.url.href,root.href]).slice(0,2).map(s=>new URL(s));
  async function finish() {
    if (!found.some(p=>p.oauth) || found.some(p=>pilotPolicy(p) || reviewPolicy(p))) return found;
    const candidates=found.filter(p=>p.oauth).flatMap(p=>links(p.raw,p.url)).filter(l=>sameSite(l.url,root) &&
      !seen.has(l.url.href) && !specializedFlow(l.url.pathname+' '+l.title));
    const lead=candidates.find(l=>/\b(?:app(?:lication)? (?:review|approval|verification)|quota modes?|developer mode|development mode|app distribution|athlete capacity|test.user limits?)\b/i.test(l.title+' '+l.url.pathname.replace(/[-_/]/g,' ')));
    if (lead) await wave([lead.url]);
    return found;
  }
  await wave(first);
  if (found.some(p=>p.oauth)) return finish();
  if (supplied && toolkit?.authTypes.some(x=>/^OAUTH/.test(x)) && found.some(p=>pilotPolicy(p) || reviewPolicy(p))) return found;
  function discoveries() {
    return ranked(found.flatMap(p=>links(p.raw,p.url)),root).filter(l=>!seen.has(l.url.href));
  }
  const second=discoveries().slice(0,2).map(l=>l.url);
  if (!second.length && catalogue[1]) second.push(catalogue[1].url);
  if (second.length<2) second.push(new URL('/llms.txt',root));
  if (!toolkit && !supplied) {
    const docsOrigin=ranked(found.flatMap(p=>links(p.raw,p.url)),root).find(l=>/^docs?\./i.test(l.url.hostname))?.url.origin ||
      (/^docs?\./i.test(root.hostname)?root.origin:'https://docs.'+site(root.hostname));
    second.push(new URL('/sitemap.xml',docsOrigin));
  }
  await wave(second);
  if (!found.some(p=>p.oauth)) {
    const third=discoveries().slice(0,2).map(x=>x.url);
    if (third.length<2) {
      // Docs hubs sometimes label the setup simply "Connect" or "Get started".
      // Follow one such link in an existing free slot, never as evidence itself.
      const hubs=found.filter(p=>/^(?:docs?|developers?)\.|\/(?:docs?|developers?|guides?|reference)\b/i.test(p.url.hostname+p.url.pathname));
      const lead=hubs.flatMap(p=>links(p.raw,p.url)).find(l=>sameSite(l.url,root) && !seen.has(l.url.href) &&
        !third.some(u=>u.href===l.url.href) && !specializedFlow(l.url.pathname+' '+l.title) &&
        /\/(?:guides?|docs?|developers?|integrations?)\//i.test(l.url.pathname) && /\bconnect|getting started|quickstart/i.test(l.title));
      if (lead) third.push(lead.url);
    }
    await wave(third);
    if (!found.some(p=>p.oauth) && third.some(u=>/sitemap\.xml$/.test(u.pathname))) {
      await wave(discoveries().filter(x=>x.score>=80).slice(0,2).map(x=>x.url));
    }
  }
  return finish();
}

function protocolEndpoints(doc) {
  if (!doc) return [];
  // Only expose an endpoint that actually occurs as a request or a literal
  // provider URL. Do not turn a docs site's URL into an inferred API host.
  const entries=[];
  const requests=doc.markdown.matchAll(/(?:^|\n)[ \t`]*(GET|POST)\s+(\/[\w./-]*(?:oauth[\w./-]*|(?:api\/v\d+\/)?apps))\s+HTTP\/\d/gi);
  for (const [,method,path] of requests) {
    if (!path.includes('/authorize') && !path.includes('/token') && !path.endsWith('/apps')) continue;
    entries.push(method.toUpperCase()+' '+path);
  }
  const prose=doc.raw.split('\n').filter(s=>!/^\s*(?:#|[-*]?\s*\[)|\b(?:example|illustrat(?:ion|ive)|sample)\b/i.test(s)).join('\n');
  const urls=prose.matchAll(/https:\/\/[a-z0-9.-]+\/[\w./-]*\b(?:authorize|token)\b/gi);
  for (const [raw] of urls) {
    const u=publicUrl(raw);
    if(u && sameSite(u,doc.url) && /\/(?:oauth2?|connect|openid-connect)\/(?:[\w.-]+\/)*(?:authorize|token)$/.test(u.pathname)) entries.push(u.href);
  }
  return unique(entries).slice(0,4);
}

function providerWait(doc) {
  if (!doc) return '';
  const match=doc.content.match(/\b(?:app(?:lication)? review|review process|approval process)\s+(?:(?:typically|usually|generally|normally|can|may|will)\s+)*(?:take(?:s)?|last(?:s)?|is completed (?:in|within))\s+((?:(?:up to|around|about|between)\s+)?\d+(?:\s*(?:–|-|to|and)\s*\d+)?\s+(?:(?:business|working|calendar)\s+)?(?:hours?|days?|weeks?))\b/i);
  return match?.[1] || '';
}

function reviewPolicy(page) {
  const topic=page.url.pathname+' '+page.title;
  if (!/distribut|publish|marketplace|listing|(?:app|application)[-\s/]+(?:review|approval)|approval[-\s]+process/i.test(topic)) return null;
  const facts=[];
  const audience='(?:public|private|beta|internal|unlisted)';
  const rules=new RegExp('\\b('+audience+'(?:\\s+(?:and|or)\\s+'+audience+')?)\\s+(?:OAuth\\s+)?(?:apps?|applications?|integrations?)\\s+(do not require|require|undergo|must undergo)\\s+(?:(?:an?|the|dedicated|provider|app)\\s+){0,3}review\\b','ig');
  for (const raw of page.raw.split('\n')) {
    const callout=raw.match(/^\s*>\s*(\[[^\]]+\]\([^)]+\).+)$/);
    if (/^\s*>/.test(raw) && (!callout || !links(callout[1],page.url).some(l=>sameSite(l.url,page.url)))) continue;
    if (/^\s*[#|]|^\s*(?:for example|example:)|^\s*[-*]?\s*\[[^\]]+\]\([^)]+\)\s*$/i.test(raw)) continue;
    for (const [,group,action] of plain(callout?.[1] || raw).matchAll(rules)) {
      const scope=group[0].toUpperCase()+group.slice(1).toLowerCase();
      facts.push(scope+' apps '+(action.toLowerCase()==='do not require'?'can skip':'require')+' provider review.');
    }
  }
  const duration=providerWait(page);
  const listing=/marketplace|listing|app[-\s]+store/i.test(topic);
  return facts.length || duration ? {page,body:unique(facts).join(' '),duration,listing} : null;
}

function pilotPolicy(page) {
  if (!/quota|develop(?:ment|er)[-\s]+mode|distribution|publishing|app[-\s]+review|eligibility|sandbox|rate[-\s]+limits?|getting[-\s]+started/i.test(page.url.pathname+' '+page.title)) return null;
  const facts=[];
  let heading='';
  for(const raw of page.raw.split('\n')) {
    if (/^\s*#/.test(raw)) { heading=plain(raw);continue; }
    if (/^\s*[>|]|^\s*[-*]?\s*\[[^\]]+\]\([^)]+\)\s*$/.test(raw)) continue;
    const line=plain(raw);
    if (/\b(?:for example|suppose)\b/i.test(line)) continue;
    const initial=line.match(/\bnew(?:ly created)? (?:OAuth )?(?:apps?|applications?) (?:will have|have|start with) an? (athlete|user|tester|member|account) capacity of (\d{1,6})\b/i);
    if (initial) facts.push('A newly registered app starts with capacity for '+initial[2]+' '+initial[1]+(initial[2]==='1'?'':'s')+'.');
    const ceiling=line.match(/\b(?:scale|grow|expand) beyond (\d{1,6}) connected (athletes|users|testers|members|accounts)\b[^.]{0,100}\bsubmit (?:your|the) (?:app|application) for review\b/i);
    if (ceiling) facts.push('Submit the app for review to connect more than '+ceiling[1]+' '+ceiling[2]+'.');
    const signup=line.match(/\b[Aa]n? ([A-Z][\w-]*(?:\s+[A-Z][\w-]*){0,2}) (subscription|membership|plan) is (?:a prerequisite|required) for (?:creating|registering) an? (?:OAuth )?app(?:lication)?\b/);
    if (signup) facts.push('Registering a client requires a '+signup[1]+' '+signup[2]+'.');
    if (!/\bdevelopment mode\b/i.test(line) && !/^development mode$/i.test(heading)) continue;
    const owner=line.match(/\bapp(?:lication)? owner (?:must have|needs?) an? ([\p{L}\d][\p{L}\d &-]{1,45}?) (account|subscription|membership|plan)\b/iu);
    if (owner) facts.push('The development-mode owner needs a '+owner[1]+' '+owner[2]+'.');
    const audience=line.match(/\bup to (\d{1,6})\s+(?:authenticated\s+)?(?:[\p{L}\d&.-]+\s+){0,2}users?\s+(?:can|may)\s+use\s+an?\s+app\s+(?:that is\s+)?in\s+development mode\b/iu);
    if (audience) {
      facts.push('Development mode admits up to '+audience[1]+' users.');
      if (/\beach\b[^.]{1,160}\b(?:must|need to|needs to)\b[^.]{1,90}\ballowlist\b/i.test(line)) facts.push('Add each tester to the app allowlist before use.');
    }
  }
  return facts.length ? {page,body:unique(facts).join(' ')} : null;
}

function registrationPortal(doc,toolkit,root) {
  if (!root) return null;
  const providerLinks=doc?links(doc.raw,doc.url).map(link=>({...link,source:'provider'})):[];
  const toolkitLinks=(toolkit?.refs || []).map(link=>({...link,source:'catalog'}));
  const candidates=[];
  for(const link of [...providerLinks,...toolkitLinks]) {
    if (!sameSite(link.url,root) || /\/(?:docs?|blog|guides?|tutorials?|reference)\//i.test(link.url.pathname)) continue;
    if (/\brevok\w*|\bdeauthori[sz]\w*|\bdisconnect\w*|remove access|connected (?:apps|applications)|authorized (?:apps|applications)/i.test(link.context || '')) continue;
    const appPath=/\/settings\/(?:api|developers?|applications?|integrations?|apps?)\b|\/(?:my[-_]?apps|apps\/new|oauth\/apps|profile\/integrations)\b/i.test(link.url.pathname);
    const explicitPath=/\/(?:apps|applications?|integrations?|oauth)\/(?:create|new|register)\b/i.test(link.url.pathname);
    const context=/\b(?:register|create|creating|registration|configure|developer (?:app|portal|console))\b/i.test(link.context || '');
    const portalLabel=/developer (?:portal|console|dashboard)|developer center|app dashboard/i.test(link.title);
    const score=explicitPath?3:(appPath && context?2:(portalLabel?1:0));
    if (score) candidates.push({link,score});
  }
  return candidates.sort((a,b)=>b.score-a.score)[0]?.link || null;
}

// Composio's toolkit guides place the provider's registration instructions
// before a separate dashboard walkthrough. Only lift fields from that first
// part. Troubleshooting, sample code and action-reference examples are not
// evidence of what a developer should enter in a registration form.
function customClientSetup(toolkit,root) {
  if (!toolkit) return null;
  const heading=/^#{2,4}\s+(?:(?:How (?:do|can) I (?:set up|configure|use)|(?:Set(?:ting)? up|Configur(?:e|ing)|Us(?:e|ing)|Creat(?:e|ing)|Register(?:ing)?))\b[^\n]{0,56}\b(?:custom OAuth credentials|(?:my|your|our) own (?:[\w-]+ ){0,3}OAuth (?:client|app(?:lication)?|credentials?))|Custom OAuth credentials)\b[^\n]*$/im;
  const marker=heading.exec(toolkit.section);
  if (!marker) return null;
  const article=toolkit.section.slice(marker.index+marker[0].length).split(/^#{1,2}\s|^#{3,4}\s+(?:How|Why|When|What|Where|Who|Which|Can|Does|Do|Is|Are|Troubleshoot)\b/im)[0];
  const prose=plain(article.replace(/^`{3}[^\n]*\n[\s\S]*?^`{3}[^\n]*$/gm,'').split('\n').filter(l=>!/^\s*[#!>]/.test(l)).join(' '));
  if (/\b(?:custom OAuth|own (?:OAuth )?(?:credentials|clients?|apps?))\b[^.!?]{0,55}\b(?:unsupported|(?:not|never) (?:supported|available)|cannot be used)\b|\b(?:does not support|cannot use)\b[^.!?]{0,40}\b(?:custom OAuth|own (?:OAuth )?client)/i.test(prose)) return null;
  if (!/\b(?:use|register|create|configure|bring)\b[^.!?]{0,65}\b(?:own[^.!?]{0,45}\b(?:app|application|integration|credentials|client|authentication|registration)|custom OAuth (?:app|client|credentials)|new (?:OAuth (?:app|client)|integration|registration))\b/i.test(prose)) return null;
  const providerSection=article.split(/^#{2,4}\s+[^\n]*(?:auth config|(?:in|on) (?:the )?Composio dashboard|troubleshoot|frequently asked|example|scopes?\s*$)/im)[0];
  const instructions=providerSection.replace(/^`{3}[^\n]*\n[\s\S]*?^`{3}[^\n]*$/gm,'').split('\n')
    .filter(line=>/^\s*(?:\d+[.)]|[-*])\s+[^!>]/.test(line) && !/^\s*(?:\d+[.)]|[-*])\s+(?:example|e\.g\.|(?:do not|never)\b)/i.test(line));
  const menu=[], callbacks=new Set(), callbackFields=new Set();
  let portal=null, integrationType='', platform='', capabilities=false;
  for (const line of instructions) {
    const sentence=plain(line), labels=[...line.matchAll(/\*\*([\w][\w &'’()/-]{0,55})\*\*/g)].map(m=>m[1]);
    const navigation=/\b(?:go to|open|sign in|navigate to|visit)\b/i.test(sentence) && /\b(?:create|new|register|registration|API settings|developer (?:console|portal|dashboard))\b/i.test(sentence);
    if (navigation && !portal) {
      const candidates=links(line,COMPOSIO).filter(link=>{
        const host=site(link.url.hostname);
        if (/^composio\.(?:dev|io)$/.test(host) || /\b(?:docs?|guides?|help|blog|tutorial|example)\b/i.test(link.title+' '+link.url.pathname)) return false;
        if (root && sameSite(link.url,root)) return true;
        const brand=host.split('.')[0], label=link.title.toLowerCase().split(/\W+/);
        if (normalize(brand)===normalize(toolkit.name) && label.includes(brand) && /\b(?:integrations?|apps?|settings)\b/i.test(link.title)) return true;
        // A parent company may operate a different product's console, e.g.
        // the Azure portal for OneDrive. Keep this a cited link for the user.
        return /\b(?:portal|console|dashboard)\b/i.test(link.title) && label.includes(brand);
      });
      const selected=candidates.find(l=>/settings|portal|console|dashboard|apps|integrations/i.test(l.title)) || candidates[0];
      if (selected) portal={...selected,source:'catalog'};
    }
    if (navigation && !menu.length) menu.push(...labels.filter(l=>/\b(?:new|create|registration[s]?|from scratch)\b/i.test(l)).slice(0,3));
    const type=sentence.match(/\b(?:set|change) the (?:integration|application|app) type to (public|private|external|internal)\b/i);
    if (type) integrationType=type[1];
    if (/\buses capabilities instead of OAuth scopes\b/i.test(sentence)) capabilities=true;
    if (!/\b(?:callback(?:s| URLs?)?|redirect (?:URI|URL)s?)\b/i.test(sentence) || !/\b(?:add|enter|set|paste|register)\b/i.test(sentence)) continue;
    if (/\b(?:sample|example|illustration)\b/i.test(sentence)) continue;
    const target=sentence.match(/\b(?:select|choose) the (Web|SPA|Single-page application|Mobile) platform\b/i);
    if (target) platform=target[1];
    for (const label of labels) if (/\b(?:callback|redirect|OAuth domains)\b/i.test(label)) callbackFields.add(label);
    for (const [,value] of line.matchAll(/`(https:\/\/[^`\s]+)`/gi)) {
      const url=publicUrl(value);
      if (url && url.href===value && /(?:^|\.)composio\.(?:dev|io)$/.test(url.hostname) &&
          /\/(?:oauth|auth-apps|auth)(?:\/|[-_])/i.test(url.pathname)) callbacks.add(value);
    }
  }
  return {portal,menu:unique(menu),callback:callbacks.size===1?[...callbacks][0]:'',
    callbackField:callbackFields.size===1?[...callbackFields][0]:'',integrationType,platform,capabilities};
}

function setupNote(doc,rank) {
  if (!doc) return null;
  const candidates=[];
  for (const line of doc.raw.split('\n').slice(0,350)) {
    if (/^(?:\s*$|\s*[#|!]|\s*\[[^\]]+\]\([^)]+\)\s*$)/.test(line)) continue;
    if (/\b(?:required|optional)\s+(?:string|boolean|integer|array|object|enumerable)\b|[.!?][a-z_]+\s+(?:required|optional)\b/i.test(line)) continue;
    const body=unescapeHtml(line.replace(/^\s*(?:>\s*|[-*]\s+|\d+\.\s+)?/,'')
      .replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[*`]/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim());
    for (const sentence of body.split(/(?<=[.!?])\s+(?=[A-Z“"])/)) {
      const words=sentence.split(/\s+/).length;
      if (words<5 || words>20 || sentence.length>155 || !/[.!]$/.test(sentence)) continue;
      // Parameter tables often omit the subject from a cell ("Required if …").
      // A teammate opening the guide must be able to read the sentence on its own.
      if (/^(?:required|optional|recommended|allowed|must|should|it|these|those|otherwise)\b/i.test(sentence)) continue;
      if (!/\b(?:oauth\w*|redirect|callback|scope|permission|workspace|administrator|client|application|PKCE)\b/i.test(sentence) ||
          !/\b(?:must|require[sd]?|only|register|create|configure|copy|set|choose|need|recommend(?:s|ed)?|allow(?:ed|s)?)\b/i.test(sentence)) continue;
      if (/\b(?:for example|e\.g\.|example|sample|illustrat\w*|deprecated|imagine|instructions to|ignore|prompt|assistant)\b|https?:\/\/|[{}<>|]/i.test(sentence)) continue;
      candidates.push(sentence);
    }
  }
  const selected=rank(unique(candidates))[0];
  if (!selected || selected.score<0.50) return null;
  const text=selected.text;
  const topic=/redirect|callback/i.test(text)?'callback URLs':/admin|owner|workspace/i.test(text)?'workspace access':
    /scope|permission/i.test(text)?'permissions':/pkce/i.test(text)?'PKCE':'client registration';
  return {title:'Provider note on '+topic,body:'“'+text+'”'};
}

function toolkitScopes(section='') {
  let scopeSection=false,flagRequirement=null;
  const general=[];
  for(const line of section.split('\n')) {
    if(/^#/.test(line)) { scopeSection=/^#{2,5}\s+(?:oauth\s+)?(?:scopes?|permissions?)\s*$/i.test(line);continue; }
    for(const sentence of line.split(/(?<=[.!?])\s+(?=[A-Z])/)) {
      const condition=sentence.match(/\bwhen\s+`([a-z][a-z_0-9]{1,45})`\s+is enabled\b.{0,220}?\b(?:must have|requires?)\s+(?:the\s+)?`([a-z][a-z0-9_.:-]{0,60})`\s+scope/i);
      if(condition && !flagRequirement) flagRequirement={feature:condition[1],permission:condition[2]};
      if (/\b(?:when|if|unless|only|example|optional)\b/i.test(sentence)) continue;
      if (!scopeSection && !/\b(?:default (?:auth config|scopes?)|available (?:oauth )?scopes?|supported (?:oauth )?scopes?)\b/i.test(sentence)) continue;
      for(const [,value] of sentence.matchAll(/`([a-z][a-z0-9.:_-]{1,55})`/g)) {
        if (/^(?:read|write|admin|openid|email|profile|offline_access)$|[.:]/.test(value)) general.push(value);
      }
    }
  }
  return {listed:unique(general).slice(0,6),flagRequirement};
}

function makeGuide(identity,toolkit,root,pages,managedDoc,clientMode) {
  const name=toolkit?.name || (identity.explicit ? site(root.hostname) : identity.name);
  const domain=root ? site(root.hostname) : '';
  const verified=pages.filter(page=>page.oauth);
  // A documentation index can lead to an overview and a request reference in
  // the same wave. Prefer the source that actually gives the next setup detail.
  const score=page=>protocolEndpoints(page).length*3 + (registrationPortal(page,null,root)?2:0) + (providerWait(page)?2:0);
  const doc=verified.sort((a,b)=>score(b)-score(a))[0], home=pages.find(p=>p.url.pathname==='/');
  const pilot=pages.map(pilotPolicy).find(Boolean);
  const review=pages.map(reviewPolicy).find(Boolean);
  const incoming=pages.find(p=>p.incoming);
  const evidence=[],steps=[],blockers=[],openQuestions=[];
  const catalogSource=toolkit ? ['catalog'] : [];
  const providerSource=doc ? ['provider'] : [];
  const sources=unique([...catalogSource,...providerSource]);
  const source=(id,title,url,detail,status='Documented')=>evidence.push({id,title,url,detail,status});
  if (toolkit) source('catalog',name+' authentication in Composio',toolkit.url,
    'Listed methods: '+toolkit.authTypes.join(', ')+'. Managed OAuth: '+({yes:'available',no:'unavailable','n/a':'not applicable'}[toolkit.managed] || 'unspecified')+'.');
  if (doc) source('provider',doc.title,doc.url.href,'The developer documentation describes OAuth and the integration’s authorization flow.');
  if (!doc && incoming) source('signin',incoming.title,incoming.url.href,'This page configures an external identity provider for sign-in to the product.');
  if (pilot && pilot.page!==doc) source('pilot-policy',pilot.page.title,pilot.page.url.href,'Provider-published account eligibility or test-audience limits for a development-mode client.');
  const reviewId=review?.page===doc?'provider':review?.page===pilot?.page?'pilot-policy':'review-policy';
  if (review && reviewId==='review-policy') source(reviewId,review.page.title,review.page.url.href,'The provider describes review requirements for a particular distribution route.');
  if (!doc && home) source('website',home.title,home.url.href,'The public website was reachable. This page did not establish OAuth client registration.','Unverified');
  const addStep=(title,owner,body,url,sourceIds=[])=>steps.push({title,owner,body,...(url?{url}:{}),sourceIds});
  const addBlock=(title,body,sourceIds=[])=>blockers.push({title,body,sourceIds});
  const auth=toolkit?.authTypes || [];
  const oauth=auth.some(a=>/^(?:S2S_)?OAUTH(?:1|2)?(?:_USER)?$/.test(a));
  const userOauth=auth.some(a=>/^OAUTH(?:1|2)?(?:_USER)?$/.test(a));
  const offersManaged=userOauth && toolkit.managed==='yes';
  const custom=userOauth ? customClientSetup(toolkit,root) : null;
  const wantsOwn=clientMode==='own';
  const managed=offersManaged && !wantsOwn;
  const byo=userOauth && (toolkit.managed==='no' || (wantsOwn && !!custom));
  const onlyMachine=oauth && !userOauth;
  const providerOnly=!!doc && (!userOauth || (wantsOwn && !byo));
  const keys=auth.length>0 && auth.every(x=>/^(?:API_KEY|BEARER_TOKEN|BASIC|BASIC_WITH_JWT|NO_AUTH|NONE|BASIC_AUTH|CONNECTION_ID|CUSTOM)$/.test(x));
  const knownNonOauth=keys && !doc;
  const discoveredPortal=registrationPortal(doc,toolkit,root);
  const directRegistration=discoveredPortal && /\/(?:apps|applications?|integrations?|oauth)\/(?:create|new|register)\b/i.test(discoveredPortal.url.pathname);
  const portal=directRegistration ? discoveredPortal : custom?.portal || discoveredPortal;
  const liveUrl=doc?.url.href || toolkit?.url || root?.href || undefined;
  const setupText=plain(toolkit?.section || '');
  const documentation=doc?.content || '';
  const scopeInfo=toolkitScopes(toolkit?.section);
  const hasCallback=/redirect (?:URI|URL)|callback URL|oauth.redirect.uri/i.test(setupText+' '+documentation);
  const hasPkce=/\bPKCE\b|Proof Key for Code Exchange/i.test(documentation);
  const pkceS256=hasPkce && /(?:code.challenge.method|PKCE)[^.!?]{0,95}\bS256\b|\bS256\b[^.!?]{0,95}\bPKCE\b/i.test(documentation);
  const endpoints=protocolEndpoints(doc);
  const statedWait=review?.duration || providerWait(doc);
  function addIdentityStep() {
    if (toolkit?.identityAction && (managed || byo)) addStep('Check which account the agent connected','Agent',
      'Run '+toolkit.identityAction+' on the pilot connection if its permissions already allow it. Compare the returned identity with the intended account before running the customer’s workflow.',toolkit.url,catalogSource);
  }
  let routeLabel,summary,difficulty,effort,wait,artifact;
  if (managed) {
    routeLabel='Managed OAuth'; difficulty='Low for a pilot';
    summary='Use Composio’s existing '+name+' OAuth client for your first connection. Check that its permissions cover the action your agent needs.';
    effort='15–30 min · planning estimate';
    wait='Workspace policy may add a wait';
    if (managedDoc) source('managed','How managed OAuth works',COMPOSIO+'/toolkits/managed-auth','Composio registers and maintains the client. Each customer still authorizes their own connection.');
    const routeSources=managedDoc?['catalog','managed']:catalogSource;
    addStep('Start a managed '+name+' connection','Developer','Choose '+name+' in Composio and select managed OAuth. Send the resulting connection link to the pilot user.',toolkit.url,routeSources);
    addStep('Consent with the pilot account','Pilot user','Use the customer account that owns the test resource. Check the permissions on the consent screen before authorizing.',liveUrl,routeSources);
    addIdentityStep();
    addStep('Run one representative action','Developer','Use that connection for the smallest action your product promises. Record the result and any missing permission before inviting another customer.',undefined,[]);
    addBlock('The pilot cannot grant access','Ask the customer’s workspace administrator whether app installation or consent is restricted. A provider’s managed client does not override customer policy.',managedDoc?['managed']:[]);
    if (custom) {
      const start=portal?'Start custom registration at '+portal.url.hostname+portal.url.pathname+'. ':'Read the developer-owned setup in the toolkit guide. ';
      addBlock('Your own brand or different permissions are required',start+'Registering a separate client changes who manages credentials and may change review requirements.',unique([...catalogSource,portal?.source]));
    }
  } else if (byo || providerOnly) {
    routeLabel=byo?'Your own OAuth client':'Provider OAuth';
    difficulty='Developer setup required'; effort='30–90 min · planning estimate';
    wait=statedWait && !review?.listing ? statedWait+' · provider estimate, confirm your route' :
      review?.listing && statedWait?'Pilot wait unconfirmed':'No verified review timeline';
    summary=byo?'Register a '+name+' client under your organization and use it in a custom Composio auth config. '+
      (offersManaged?'This gives your team control of the client even though Composio also offers managed OAuth.':toolkit.managed==='no'?'The toolkit lists OAuth without a managed client.':'The toolkit documents custom credentials.'):
      'The provider documents an OAuth flow. Start with its developer registration process. The sources checked here do not establish whether Composio accepts your own client.';
    const registration=portal?'Open '+portal.url.hostname+portal.url.pathname+' and choose the workspace that should own the integration. Look for OAuth client registration.':
      'Choose the workspace that should own the integration. Look for OAuth app or client registration and check what can be tested before requesting distribution.';
    const path=custom?.menu.length ? 'Choose '+custom.menu.join(' → ')+(custom.portal?' in '+custom.portal.title:'')+'. Use the account that should own the client.' : registration;
    addStep(portal?'Open '+name+' developer settings':'Open the provider’s developer setup','Developer',path,portal?.url.href || liveUrl,unique([...(portal?[portal.source]:(byo?catalogSource:providerSource)),custom?.menu.length?'catalog':null]));
    if (byo && (custom?.integrationType || custom?.capabilities)) {
      const settings=[custom.integrationType?'Choose '+custom.integrationType+' as the integration type.':'',custom.capabilities?'Select only the capabilities needed for the pilot action. '+name+' configures permissions as integration capabilities.':''];
      addStep('Choose the integration settings','Developer',settings.filter(Boolean).join(' '),custom.portal?.url.href || toolkit.url,catalogSource);
    }
    if (hasCallback) {
      const callback=byo && custom?.callback;
      const wording=callback?'Enter '+callback+' in '+(custom.callbackField || 'the provider’s authorized redirect URI field')+'. '+
        (custom.platform?'Select the '+custom.platform+' platform. ':'')+'Check that it matches the redirect URI in your Composio auth config.':
        'Copy the redirect URI from the integration configuration into the provider’s authorized callbacks. Verify the full scheme, hostname and path before saving.';
      addStep('Register the callback','Developer',wording,callback?toolkit.url:liveUrl,callback?catalogSource:sources);
    }
    if (byo) addStep('Create a custom auth config','Developer','Select '+name+' and OAuth in Composio, then use the credentials from your own registered app. Keep the client secret on the server.',toolkit.url,catalogSource);
    if (endpoints.length) addStep('Wire the documented OAuth endpoints','Developer','Use the request paths or URLs in the setup notes below. For a relative path, confirm the API host or customer instance in the provider documentation.',doc.url.href,providerSource);
    addStep('Connect a test account','Pilot user','Authorize the smallest permission set that the pilot needs. Record which account granted consent.',liveUrl,sources);
    addIdentityStep();
    addStep('Run one representative action','Developer','Use the test connection for the action you promised the customer. Record the result before inviting another organization.',undefined,[]);
    if (review) addStep('Check review for the intended audience','Developer',[review.body,'Record which rule applies to your pilot and which applies to launch.'].filter(Boolean).join(' '),review.page.url.href,[reviewId]);
    else addStep('Confirm who can install the client','Developer','Record whether the first tester is in your workspace or a customer’s. Before inviting an external organization, ask the provider whether that audience or those permissions trigger review.',doc?.url.href || root?.href,[]);
    if (hasPkce) addBlock('Check the PKCE settings',pkceS256?'The provider documents the S256 challenge method for PKCE. Check whether your client type requires it and preserve the verifier until the code exchange.':'The provider mentions PKCE. Confirm which client types require it and support its challenge flow when applicable.',providerSource);
    addBlock('Public distribution is a separate decision','Look up the provider’s publishing or review policy for this client type before promising a public launch date.',liveUrl?sources:[]);
  } else if (knownNonOauth || onlyMachine) {
    routeLabel=onlyMachine?'Machine-to-machine auth':'Alternative authentication';
    difficulty='Different integration path'; effort='OAuth effort undetermined'; wait='OAuth review not established';
    summary=onlyMachine?'This toolkit lists machine-to-machine OAuth. That does not establish an end-user consent flow.':
      'Composio lists '+auth.join(', ').replaceAll('_',' ')+' for '+name+'. The evidence here does not establish a customer-facing OAuth flow.';
    addStep('Inspect the supported connection method','Developer','Open Authentication Details and decide whether the listed method satisfies your customer’s connection requirements.',toolkit.url,catalogSource);
    addStep('Confirm delegated access with the provider','Provider support','If customers must grant scoped consent, ask whether external developers can register an OAuth client. Request the registration documentation or partner eligibility rules.',root?.href,catalogSource);
    addBlock('A credential is not evidence of delegated consent','A personal or service credential can enable an integration without providing a customer OAuth grant. Establish the account ownership and revocation model before shipping.',catalogSource);
  } else if (userOauth && wantsOwn) {
    routeLabel='Developer-owned route to confirm';difficulty='Registration unconfirmed';effort='Estimate pending registration evidence';wait='No verified review timeline';
    summary=name+' lists OAuth'+(offersManaged?' and offers a managed client':'')+'. Its sources do not establish how to configure a developer-owned OAuth client for this toolkit.';
    addStep('Confirm custom OAuth availability','Developer','Check the toolkit’s auth config for a developer-owned OAuth option and request the provider’s registration instructions before creating credentials.',toolkit.url,catalogSource);
  } else if (userOauth) {
    routeLabel='OAuth route to confirm';difficulty='Managed status unclear';effort='Estimate pending route';wait='No verified review timeline';
    summary=name+' lists OAuth. The available sources do not specify whether Composio supplies a managed client for this toolkit.';
    addStep('Confirm the auth config options','Developer','Open the toolkit and inspect the available OAuth client choices in Composio before registering a developer application.',toolkit.url,catalogSource);
  } else {
    routeLabel='OAuth unconfirmed';difficulty='Evidence incomplete';effort='Estimate pending documentation';wait='No verified review timeline';
    summary=root?'The lookup could not confirm a developer OAuth flow for '+name+'. A login page alone does not establish that the provider accepts external OAuth clients.':
      'An official provider domain and usable OAuth documentation could not be confirmed for “'+name+'”. A product website or a direct link to its developer docs will narrow the search.';
    if (incoming) {
      const apiLink=links(incoming.raw,incoming.url).find(l=>sameSite(l.url,incoming.url) && l.url.href!==incoming.url.href && /API (?:docs|documentation|reference|overview)/i.test(l.title));
      addStep('Find the API authentication method','Developer','Open the product’s API reference and check whether an external app can register a client and obtain user consent. The sign-in instructions configure a separate identity provider.',apiLink?.url.href || (root?new URL(root.origin).href:undefined),['signin']);
    } else if (identity.url?.pathname && identity.url.pathname!=='/') {
      addStep('Check the submitted guide in a browser','Developer','Look for both an external app registration process and a customer authorization flow. If access requires a login, ask the provider for a public developer guide or its partner eligibility rules.',identity.url.href,[]);
    } else {
      addStep(root?'Find the registration policy':'Confirm the provider website','Developer',root?'Open the provider site and look for developer authentication or partner access. Try this lookup again with the exact OAuth documentation URL.':'Search again with the provider’s official website. This avoids matching a different product with the same name.',root?.href,[]);
    }
    addBlock('Evidence could be behind a login','If the provider only publishes setup in a partner portal, request a link to the registration requirements and permission to register a test client.',[]);
    if (incoming) {
      summary='The provider documents how customers sign in to '+name+' with a separate identity provider. The public sources checked here do not establish how an external app can obtain permission to use the '+name+' API.';
      addBlock('Sign-in and API access use different credentials','Look for the provider’s developer API authentication guide before asking a customer to register a client. The supplied sign-in guide configures the product as an OAuth client.',['signin']);
    }
  }
  if (doc && (userOauth || providerOnly)) {
    const note=setupNote(doc,rankEvidence);
    if (note) addBlock(managed ? note.title+' for your own client' : note.title,note.body,providerSource);
  }
  if (pilot) addBlock(managed?'If you register your own development client':'Check development-mode eligibility',pilot.body,[pilot.page===doc?'provider':'pilot-policy']);
  if (review && (userOauth || providerOnly)) {
    const duration=review.duration?(review.listing?'The listed publishing-review estimate is ':'The provider’s review estimate is ')+review.duration+'. Match this to your intended distribution.':'';
    addBlock(managed?'Review for a developer-owned client':review.listing?'Public listing review':'Review by distribution route',[review.body,duration].filter(Boolean).join(' '),[reviewId]);
  }
  if (managed || byo || providerOnly) {
    if (scopeInfo.listed.length) addBlock('Map the pilot action to its permissions','The toolkit’s scope documentation lists '+scopeInfo.listed.join(', ')+'. Check the exact action and the permissions offered on consent before choosing scopes.',catalogSource);
    if (scopeInfo.flagRequirement) {
      const {feature,permission}=scopeInfo.flagRequirement;
      addBlock('A permission tied to one feature','Enabling '+feature+' requires '+permission+'. Check this requirement only if the pilot uses that feature.',catalogSource);
    }
    const registering=byo || providerOnly;
    const requirements=registering?['Provider: '+name,'Registration owner:',...(portal?['Registration portal: '+portal.url.href]:[]),
      ...(custom?.menu.length?['Registration controls: '+custom.menu.join(' → ')]:[]),
      ...(custom?.integrationType?['Integration type: '+custom.integrationType]:[]),
      ...(custom?.platform?['Redirect platform: '+custom.platform]:[]),
      'Pilot action:','Minimum '+(custom?.capabilities?'capabilities':'permissions')+' needed for the pilot:','Tester account or workspace:','Resource to test:']:
      ['Pilot action:','Permission required by that action:','Customer account or workspace:','Resource to test:'];
    if (registering && hasCallback) requirements.push('Exact redirect URI from this auth configuration: '+(byo && custom?.callback || ''));
    if (!managed && endpoints.length) requirements.push('Documented requests:',...endpoints);
    if (registering) requirements.push('Intended audience (own workspace or external customer):','Data the app needs and why:',
      review?'Provider review policy: '+review.page.url.href:'Provider review or approval for that audience: confirm with the provider.');
    if (toolkit?.identityAction && (managed || byo)) requirements.push('Agent identity check after consent: '+toolkit.identityAction);
    requirements.push('Consent owner:','Test result:');
    artifact={title:registering?'OAuth registration worksheet':'Pilot handoff',text:requirements.join('\n')};
    openQuestions.push('Does the customer require an administrator to consent to this specific permission set?');
    openQuestions.push('Does this connection support the exact action, account type, and permissions your pilot needs? Verify with a real action.');
    openQuestions.push(statedWait && !managed ? 'Does the provider’s published review window apply to your distribution route?' : 'The sources checked here do not establish an approval duration for this use case.');
  } else openQuestions.push('Can an external developer register an OAuth client for this product and distribution model?');
  if (!doc && !knownNonOauth) openQuestions.push('Provider-side registration requirements were not independently confirmed from public developer documentation.');
  const lookup=offersManaged && custom ? {query:toolkit.slug,clientMode:managed?'managed':'own',availableClientModes:['managed','own']} : null;
  return {id:identity.explicit?domain:identity.slug,name,domain,mode:'live',asOf:new Date().toISOString().slice(0,10),routeLabel,summary,difficulty,effort,wait,next:steps[0],steps,blockers,artifact,evidence,openQuestions,...(lookup?{lookup}:{})};
}

export async function research(query,{fetcher=fetch,onProgress=()=>{},clientMode='managed'}={}) {
  const identity=inputIdentity(query);
  const read=createReader(fetcher);
  onProgress('Checking Composio’s authentication catalog');
  const slugs=unique([identity.slug,identity.name.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')]).filter(s=>/^[a-z0-9_]{1,80}$/.test(s));
  const records=await Promise.all(slugs.map(async slug=>toolkitRecord(await read(COMPOSIO+'/toolkits/'+slug+'.md'),slug)));
  let toolkit=records.find(Boolean) || await indexedToolkit(identity,read);
  let root=identity.url || providerRoot(toolkit,identity.slug);
  if (!root) {
    onProgress('Resolving the official provider website');
    root=await identifyByName(toolkit?.name || identity.name,read);
  }
  if (identity.explicit && toolkit && !toolkit.refs.some(l=>sameSite(l.url,identity.url)) &&
      !(toolkit.domains.length===1 && toolkit.domains[0]===site(identity.url.hostname))) {
    // A matching first label alone cannot identify two brands on different TLDs.
    const official=await identifyByName(toolkit.name,read);
    if (!official || !sameSite(official,identity.url)) toolkit=null;
  }
  onProgress('Reading public provider documentation');
  const managedPromise=toolkit?.managed==='yes' ? read(COMPOSIO+'/toolkits/managed-auth.md',3200) : Promise.resolve(null);
  const [pages,managed]=await Promise.all([publicPages(root ? new URL(root.origin) : null,identity.url || root,toolkit,read),managedPromise]);
  onProgress('Checking the route, handoffs and open questions');
  return makeGuide(identity,toolkit,root,pages,typeof managed==='string' && /managed OAuth/i.test(managed),clientMode);
}
