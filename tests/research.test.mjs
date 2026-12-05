import test from 'node:test';
import assert from 'node:assert/strict';
import { research } from '../core/research.mjs';

const catalog='https://docs.composio.dev/toolkits/';
const reader='https://r.jina.ai/';
function record({auth='OAUTH2',managed='Yes',refs='',name='Acme'}={}) {
  return '# '+name+'\n- **Auth:** '+auth+'\n- **Composio-managed OAuth available?** '+managed+'\n- **Slug:** `'+name.toUpperCase()+'`\n\n'+refs+'\n## Tools\n';
}
function fixture(pages) {
  const seen=[];
  return {seen,fetcher:async (url,options)=>{
    seen.push(url);
    assert.equal(options.redirect,'manual');
    return Object.hasOwn(pages,url) ? new Response(pages[url]) : new Response('Missing',{status:404});
  }};
}
function page(url,title,body){return 'Title: '+title+'\n\nURL Source: '+url+'\n\nMarkdown Content:\n'+body;}

test('managed catalog route survives optional custom instructions and an API key',async()=>{
  const f=fixture({[catalog+'acme.md']:record({auth:'OAUTH2, API_KEY',refs:'### Create your own OAuth client\nUse a custom OAuth app when you need your own brand.'}),[catalog+'managed-auth.md']:'# Managed OAuth'});
  const progress=[];
  const g=await research('Acme',{fetcher:f.fetcher,onProgress:x=>progress.push(x)});
  assert.equal(g.routeLabel,'Managed OAuth');
  assert.equal(g.next.owner,'Developer');
  assert.ok(g.evidence.some(s=>s.id==='catalog'));
  assert.ok(progress.length>=3);
});
test('a selectable developer-owned route builds a sourced registration packet and an agent identity check',async()=>{
  const callback='https://backend.composio.dev/api/v1/auth-apps/add';
  const portal='https://acme.com/profile/integrations', doc='https://acme.com/developers/oauth';
  const refs='### How do I set up custom OAuth credentials for Acme?\nUse your own Acme integration for your branding.\n'+
    '### Create the Acme integration\n1. Go to [Acme integrations]('+portal+') and click **New integration**.\n'+
    '2. Set the integration type to **Public**.\n3. Under **Redirect URI**, select the **Web** platform and enter `'+callback+'`.\n'+
    '4. Under **Capabilities**, choose only the access you need. Acme uses capabilities instead of OAuth scopes.\n'+
    '### Create the auth config in Composio\n1. Enter a redirect URI such as `https://wrong.composio.dev/auth/example`.';
  const action='### Get current user\n**Slug:** `ACME_GET_CURRENT_USER`\nReturns the currently authenticated account.\n#### Output\n| `successful` | boolean | Yes | Success |';
  const f=fixture({[catalog+'acme.md']:record({refs})+action,[reader+doc]:page(doc,'OAuth clients','Register your OAuth client and configure its callback URL.')});
  const input=doc+'?private_token=redacted';
  const [managed,own]=await Promise.all(['managed','own'].map(clientMode=>research(input,{clientMode,fetcher:f.fetcher})));
  assert.deepEqual(managed.lookup,{query:'acme',clientMode:'managed',availableClientModes:['managed','own']});
  assert.deepEqual(own.lookup,{...managed.lookup,clientMode:'own'});
  assert.equal(managed.routeLabel,'Managed OAuth');assert.equal(own.routeLabel,'Your own OAuth client');assert.match(own.summary,/also offers managed/);
  assert.ok(!managed.steps.some(s=>s.title==='Register the callback'));assert.ok(!own.steps.some(s=>s.title.startsWith('Start a managed')));
  assert.equal(own.next.url,portal);assert.match(own.next.body,/New integration/);assert.ok(own.next.sourceIds.includes('catalog'));
  assert.match(own.steps.find(s=>s.title==='Register the callback').body,/Redirect URI.*Web/);
  assert.ok(own.steps.find(s=>s.owner==='Agent').body.includes('ACME_GET_CURRENT_USER'));
  assert.ok(own.steps.findIndex(s=>s.owner==='Pilot user')<own.steps.findIndex(s=>s.owner==='Agent'));
  assert.equal(own.artifact.title,'OAuth registration worksheet');assert.match(own.artifact.text,/Integration type: Public/);
  assert.ok(own.artifact.text.includes(callback));assert.match(own.artifact.text,/Minimum capabilities/);assert.doesNotMatch(JSON.stringify(own),/wrong\.composio|private_token/);
});
test('managed status, a generic credentials suggestion, an empty FAQ and an unsupported FAQ never establish a custom client',async()=>{
  for (const refs of ['Use your own credentials for production.','### How do I set up custom OAuth credentials for Acme?\n### Troubleshooting','### How do I set up custom OAuth credentials for Acme?\nCustom OAuth credentials are not supported.']) {
    const f=fixture({[catalog+'acme.md']:record({auth:'OAUTH2, API_KEY',refs})});
    const own=await research('Acme',{clientMode:'own',fetcher:f.fetcher});
    assert.equal(own.lookup,undefined);assert.equal(own.routeLabel,'Developer-owned route to confirm');
    assert.equal(own.next.title,'Confirm custom OAuth availability');assert.equal(own.artifact,undefined);
  }
  const f=fixture({[catalog+'acme.md']:record({auth:'API_KEY',managed:'N/A',refs:'### How do I set up custom OAuth credentials for Acme?\nUse your own OAuth client.'})});
  const g=await research('Acme',{clientMode:'own',fetcher:f.fetcher});assert.equal(g.routeLabel,'Alternative authentication');assert.equal(g.lookup,undefined);
});
test('a different-domain vendor console needs a matching label and registration action in the catalog',async()=>{
  const base='### How do I set up custom OAuth credentials for Acme?\nUse your own Acme OAuth client.\n### Create the app\n';
  for (const [link,expected] of [['https://portal.vendor.com/',true],['https://portal.unrelated.com/',false]]) {
    const f=fixture({[catalog+'acme.md']:record({refs:base+'1. Sign in to [Vendor portal]('+link+'), open **App registrations**, then click **New registration**.'})});
    const g=await research('Acme',{clientMode:'own',fetcher:f.fetcher});
    assert.equal(g.next.url===link,expected);assert.ok(!f.seen.includes(link));
  }
});
test('sample and ambiguous redirects and actions requiring extra inputs do not become agent setup instructions',async()=>{
  const refs='### How do I set up custom OAuth credentials for Acme?\nUse your own Acme OAuth client.\n### Create the app\n'+
    '1. For example, enter the redirect URI `https://sample.composio.dev/auth/callback`.\n'+
    '2. For one platform enter the redirect URI `https://one.composio.dev/auth/callback`.\n'+
    '3. For another platform enter the redirect URI `https://two.composio.dev/auth/callback`.\n';
  const action='### Get current user\n**Slug:** `ACME_GET_CURRENT_USER`\nReturns the authenticated user.\n#### Input Parameters\n| `id` | string | Yes | Required user ID |\n#### Output\n';
  const f=fixture({[catalog+'acme.md']:record({refs})+action});const own=await research('Acme',{clientMode:'own',fetcher:f.fetcher});
  assert.ok(own.steps.some(s=>s.title==='Register the callback'));assert.doesNotMatch(own.artifact.text,/(?:one|two|sample)\.composio/);
  assert.ok(!own.steps.some(s=>s.owner==='Agent'));assert.doesNotMatch(own.artifact.text,/ACME_GET_CURRENT_USER/);
});
test('mixed API key and OAuth with no managed client requires BYO',async()=>{
  const f=fixture({[catalog+'acme.md']:record({auth:'API_KEY, OAUTH2',managed:'No',refs:'1. Set the callback URL in the OAuth client.'})});
  const g=await research('Acme',{fetcher:f.fetcher});
  assert.equal(g.routeLabel,'Your own OAuth client');
  assert.ok(g.steps.some(s=>s.title==='Register the callback'));
});
test('key-only record limits its claim to toolkit coverage',async()=>{
  const f=fixture({[catalog+'acme.md']:record({auth:'API_KEY',managed:'N/A'})});
  const g=await research('Acme',{fetcher:f.fetcher});
  assert.equal(g.routeLabel,'Alternative authentication');
  assert.match(g.summary,/does not establish/);
  assert.ok(g.openQuestions.length);
});
test('an official host in the action reference resolves the app; a conditional scope stays out of the handoff',async()=>{
  const doc=record({name:'Figma',auth:'OAUTH2, API_KEY',refs:'### Why does fetching variables need a different permission?\nWhen `include_variables` is enabled, the connected account must have the `file_variables:read` scope.'})+
    '### Read a file\nThe file URL looks like https://www.figma.com/design/FILE_KEY.';
  const f=fixture({[catalog+'figma.md']:doc});
  const g=await research('Figma',{fetcher:f.fetcher});
  assert.equal(g.domain,'figma.com');assert.equal(g.routeLabel,'Managed OAuth');
  assert.doesNotMatch(g.artifact.text,/file_variables:read/);
  assert.ok(g.blockers.some(b=>b.body.includes('Enabling include_variables requires file_variables:read.')));
});
test('same brand label on an unrelated domain cannot inherit its managed client',async()=>{
  const f=fixture({[catalog+'acme.md']:record({refs:'Go to [Acme apps](https://acme.com/settings/apps).'}),[reader+'https://acme.dev/']:page('https://acme.dev/','Another Acme','Sign in to track your time.')});
  const g=await research('acme.dev',{fetcher:f.fetcher});
  assert.equal(g.routeLabel,'OAuth unconfirmed');
  assert.ok(!g.evidence.some(s=>s.id==='catalog'));
});
test('a third-party social-login OAuth link does not make the app a provider',async()=>{
  const f=fixture({[reader+'https://violettools.org/']:page('https://violettools.org/','Violet','[OAuth sign in](https://accounts.google.com/oauth/authorize)')});
  const g=await research('violettools.org',{fetcher:f.fetcher});
  assert.equal(g.routeLabel,'OAuth unconfirmed');
  assert.ok(!f.seen.some(x=>x.includes('accounts.google.com')));
});
test('an API consumer’s OIDC setup is documented as sign-in, not delegated API access',async()=>{
  const u='https://violettools.org/administration/oauth';
  const f=fixture({[reader+u]:page(u,'OAuth Authentication','Violet supports 3rd party authentication via OpenID Connect, an identity layer built on top of OAuth2. A new client application needs to be configured in the third-party authentication server. Set the redirect URI and client ID in Violet.')});
  const g=await research(u,{fetcher:f.fetcher});
  assert.equal(g.routeLabel,'OAuth unconfirmed');assert.match(g.summary,/separate identity provider/);
  assert.ok(g.evidence.some(s=>s.id==='signin' && s.url===u));assert.ok(!g.evidence.some(s=>s.id==='provider'));
});
test('live directory resolves a branded name with an unexpected canonical slug',async()=>{
  const txt='| [VioletDrive](/toolkits/violet_drive.md) | `VIOLET_DRIVE` | 41 | 0 | OAUTH2 | Yes |';
  const f=fixture({['https://docs.composio.dev/toolkits.md']:txt,[catalog+'violet_drive.md']:record({name:'VioletDrive'}).replace('`VIOLETDRIVE`','`VIOLET_DRIVE`')});
  const g=await research('VioletDrive',{fetcher:f.fetcher});assert.equal(g.routeLabel,'Managed OAuth');assert.match(g.evidence[0].url,/violet_drive$/);
});
test('a product edition requires positive evidence in the canonical toolkit prose',async()=>{
  const txt='| [Acme](/toolkits/acme.md) | `ACME` | 4 | 0 | OAUTH2 | Yes |';
  const blank=record(),checked=blank+'Create a bill in Acme Online.\n';
  for(const [raw,expected] of [[blank,'OAuth unconfirmed'],[checked,'Managed OAuth']]){
    const f=fixture({['https://docs.composio.dev/toolkits.md']:txt,[catalog+'acme.md']:raw});
    assert.equal((await research('Acme Online',{fetcher:f.fetcher})).routeLabel,expected);
  }
});
test('a free crawl slot follows a neutral Connect link from an official developer hub',async()=>{
  const root='https://violettools.org/',hub=root+'developers',guide=root+'guides/connect';
  const f=fixture({[reader+root]:page(root,'Violet','[Developers]('+hub+')'),[reader+hub]:page(hub,'Developer guides','[Connect]('+guide+')\n[External guide](https://unrelated-service.com/guides/connect)'),[reader+guide]:page(guide,'Connect your app','Our developer API supports OAuth for authorization code grants. Register an OAuth application with its callback URL.')});
  const g=await research(root,{fetcher:f.fetcher});assert.equal(g.routeLabel,'Provider OAuth');
  assert.ok(g.evidence.some(s=>s.url===guide));assert.ok(!f.seen.some(x=>x.includes('unrelated-service.com')));
});
test('an explicit create-application path outranks general API settings',async()=>{
  const u='https://violettools.org/developers/oauth',settings='https://violettools.org/settings/api',create='https://violettools.org/applications/new';
  const f=fixture({[reader+u]:page(u,'OAuth setup','Use OAuth authorization code grants for customer connections.\n[API settings]('+settings+')\nRegister your client in [Create application]('+create+').')});
  const g=await research(u,{fetcher:f.fetcher});assert.equal(g.next.url,create);
});
test('an enterprise MCP guide and a client-credentials grant cannot establish a general customer OAuth flow',async()=>{
  for(const [path,title] of [['guides/mcp/enterprise-managed-authorization','Enterprise-managed authorization'],['guides/client-credentials','Client credentials grant']]) {
    const u='https://developers.violettools.org/'+path;
    const f=fixture({[reader+u]:page(u,title,'Register an OAuth client and configure a redirect URI to obtain a token from the token endpoint.')});
    const g=await research(u,{fetcher:f.fetcher});
    assert.equal(g.routeLabel,'OAuth unconfirmed');assert.ok(!g.evidence.some(s=>s.id==='provider'));
  }
});
test('a documentation index supplies links, never primary evidence itself',async()=>{
  const url='https://developers.violettools.org/llms.txt',auth='https://developers.violettools.org/guides/oauth';
  const f=fixture({[reader+url]:page(url,'Developer guides','OAuth clients use an authorization code and a redirect URI.\n[OAuth guide]('+auth+')'),[reader+auth]:page(auth,'OAuth guide','Register an OAuth client and configure its callback URL.')});
  const g=await research(url,{fetcher:f.fetcher});assert.equal(g.evidence.find(x=>x.id==='provider')?.url,auth);
});
test('outside the catalog, a provider documentation index leads to live OAuth steps',async()=>{
  const root='https://violettools.org/',docs=root+'developers/oauth';
  const f=fixture({[reader+root]:page(root,'Violet','Welcome to Violet.'),[reader+root+'llms.txt']:page(root+'llms.txt','Docs index','[OAuth clients]('+docs+')'),[reader+docs]:page(docs,'Register a Violet OAuth client','Register an OAuth client in [developer console]('+root+'settings/apps). Set a redirect URI. Use the authorization code flow and PKCE with S256. App review typically takes 2–5 business days.\n\nPOST /oauth/token HTTP/1.1\n\nSee https://violettools.org/entities/Token for the response type.')});
  const g=await research(root,{fetcher:f.fetcher});
  assert.equal(g.routeLabel,'Provider OAuth');
  assert.ok(g.evidence.some(s=>s.url===docs && s.status==='Documented'));
  assert.ok(g.blockers.some(s=>s.body.includes('S256')));
  assert.equal(g.next.url,root+'settings/apps');
  assert.match(g.artifact.text,/POST \/oauth\/token/);
  assert.doesNotMatch(g.artifact.text,/entities\/Token/);
  assert.match(g.wait,/2–5 business days/);
});
test('an empty reader title falls back to the source heading',async()=>{
  const u='https://violettools.org/developers/oauth.md';
  const f=fixture({[reader+u]:page(u,' ','# Violet OAuth registration\n\nRegister an OAuth client with a redirect URI.')});
  const g=await research(u,{fetcher:f.fetcher});
  assert.equal(g.evidence[0].title,'Violet OAuth registration');
});
test('name outside the catalog resolves its official site and follows its documentation sitemap',async()=>{
  const api='https://www.wikidata.org/w/api.php?',db='https://docs.violettools.org',root='https://violettools.org/';
  const spec=db+'/spec/oauth/',methods=db+'/methods/oauth/';
  const f=fixture({
    [api+'action=wbsearchentities&search=Violet&language=en&limit=6&format=json']:JSON.stringify({search:[{id:'Q12345',label:'Violet',description:'software platform'}]}),
    [api+'action=wbgetclaims&entity=Q12345&property=P856&format=json']:JSON.stringify({claims:{P856:[{rank:'preferred',mainsnak:{datavalue:{value:root}}}]}}),
    [reader+root]:page(root,'Violet','Tools for the team.'),
    [reader+db+'/sitemap.xml']:page(db+'/sitemap.xml','Index','<loc>'+db+'/en/sitemap.xml</loc>'),
    [reader+db+'/en/sitemap.xml']:page(db+'/en/sitemap.xml','Index','<loc>'+spec+'</loc>\n<loc>'+methods+'</loc>'),
    [reader+spec]:page(spec,'OAuth overview','Violet supports OAuth for authorization code grants.'),
    [reader+methods]:page(methods,'OAuth requests','Violet supports OAuth for authorization code grants.\nPOST /oauth/token HTTP/1.1')
  });
  const g=await research('Violet',{fetcher:f.fetcher});
  assert.equal(g.domain,'violettools.org');assert.equal(g.routeLabel,'Provider OAuth');
  assert.match(g.artifact.text,/POST \/oauth\/token/);
  assert.equal(g.evidence.find(x=>x.id==='provider').url,methods);
});
test('navigation and isolated code samples do not establish OAuth support',async()=>{
  const url='https://violettools.org/developers';
  const f=fixture({[reader+url]:page(url,'Developer reference','# OAuth\n[Authorization code](https://accounts.google.com/authorize)\nFor example, a third-party OAuth client might use a redirect URI.\n```\nPOST /oauth/token HTTP/1.1\n```')});
  const g=await research(url,{fetcher:f.fetcher});
  assert.equal(g.routeLabel,'OAuth unconfirmed');
  assert.equal(g.artifact,undefined);
});
test('ranked notes quote a self-contained provider sentence with its citation',async()=>{
  const u='https://violettools.org/developers/oauth';
  const f=fixture({[reader+u]:page(u,'OAuth setup','Violet supports OAuth for authorization code grants.\nRequired if PKCE is used during the authorization request.\nThe client secret, obtained during app registration.token required String.\nRegister an OAuth client and configure the redirect callback URL in your developer dashboard.')});
  const g=await research(u,{fetcher:f.fetcher});
  const note=g.blockers.find(b=>b.title.startsWith('Provider note'));
  assert.ok(note);assert.deepEqual(note.sourceIds,['provider']);
  assert.match(note.body,/Register an OAuth client/);assert.doesNotMatch(note.body,/Required if/);
  assert.ok(note.body.split(/\s+/).length<=20);
});
test('a cross-origin public-reader redirect is discarded',async()=>{
  const input='https://violettools.org/developers/oauth';
  const f=fixture({[reader+input]:page('https://other-vendor.com/oauth','OAuth registration','Register an OAuth client with a redirect URI.')});
  const g=await research(input,{fetcher:f.fetcher});
  assert.equal(g.routeLabel,'OAuth unconfirmed');
});
test('a second fixed reader can recover primary evidence and a revocation page cannot become the setup action',async()=>{
  const u='https://developers.violettools.org/docs/authentication/';
  const f=fixture({['https://markdown.new/'+u]:page(u,'OAuth authentication','Register an OAuth client with a callback URL.\nA user can revoke access on their [My Apps](https://violettools.org/settings/apps) page.')});
  const g=await research(u,{fetcher:f.fetcher});
  assert.equal(g.routeLabel,'Provider OAuth');assert.equal(g.next.url,u);
  assert.ok(g.evidence.some(s=>s.url===u && s.status==='Documented'));
});
test('a separate official quota page can supply pilot eligibility without being treated as OAuth registration proof',async()=>{
  const url='https://developer.acme.com/documentation/quota-modes';
  const f=fixture({[catalog+'acme.md']:record({managed:'No',refs:'[Developer dashboard](https://developer.acme.com/dashboard)'}),
    [reader+url]:page(url,'Quota modes','The app owner must have an Acme Plus account for apps in development mode to function.\nUp to 5 authenticated Acme users can use an app that is in development mode. Each user will need to be added to the allowlist before use.')});
  const g=await research(url,{fetcher:f.fetcher});
  assert.equal(g.routeLabel,'Your own OAuth client');
  const policy=g.blockers.find(b=>b.title==='Check development-mode eligibility');
  assert.match(policy.body,/Acme Plus/);assert.match(policy.body,/up to 5 users/);assert.match(policy.body,/allowlist/);
  assert.equal(g.evidence.find(s=>s.id==='pilot-policy').url,url);assert.ok(!g.evidence.some(s=>s.id==='provider'));
});
test('a linked listing policy gets its own citation and its review wait stays separate from the pilot',async()=>{
  const doc='https://violettools.org/developers/oauth',policy='https://violettools.org/marketplace/app-review';
  const f=fixture({[reader+doc]:page(doc,'OAuth clients','Register an OAuth client and configure its callback URL.\n[App review]('+policy+')'),
    [reader+policy]:page(policy,'Marketplace app review','Public and unlisted apps undergo a dedicated review process.\nPrivate and beta apps do not require review.\nApp review typically takes 3–5 business days.\nSubmit your changes within 20 days.')});
  const g=await research(doc,{fetcher:f.fetcher});assert.equal(g.wait,'Pilot wait unconfirmed');
  const b=g.blockers.find(b=>b.title==='Public listing review');assert.match(b.body,/3–5 business days/);assert.doesNotMatch(b.body,/20/);
  assert.match(b.body,/Private and beta apps can skip/);assert.equal(g.evidence.find(s=>s.id===b.sourceIds[0]).url,policy);
});
test('app-connection capacity and owner eligibility stay distinct from rate limits and commercial seats',async()=>{
  const p='https://developer.acme.com/docs/rate-limits/';
  const f=fixture({[catalog+'acme.md']:record({managed:'No',refs:'[Developer dashboard](https://developer.acme.com/dashboard)'}),
    [reader+p]:page(p,'API rate limits','Newly created apps will have an athlete capacity of 1.\nIf you want to scale beyond 10 connected athletes you must submit your app for review.\n## Development mode\nThe app owner must have an Acme Plus account.\n## Commercial plans\nThe app owner must have an Acme Elite account. Up to 99 users receive commercial seats.\nThe rate limit is 200 requests per minute.')});
  const g=await research(p,{fetcher:f.fetcher}),b=g.blockers.find(x=>x.title==='Check development-mode eligibility');
  assert.match(b.body,/1 athlete/);assert.match(b.body,/more than 10 athletes/);assert.match(b.body,/Acme Plus/);assert.doesNotMatch(b.body,/99|200|Elite/);
});
test('failed documentation and incoming-only sign-in offer a specific human handoff',async()=>{
  const u='https://violettools.org/developers/authentication';
  const missing=await research(u,{fetcher:fixture({}).fetcher});
  assert.equal(missing.next.title,'Check the submitted guide in a browser');
  const incoming=fixture({[reader+u]:page(u,'OAuth sign-in','Violet supports third-party authentication via OpenID Connect on top of OAuth2. Configure the client ID in your external authentication server.\n[API reference](https://violettools.org/api/ref)')});
  const g=await research(u,{fetcher:incoming.fetcher});assert.equal(g.next.url,'https://violettools.org/api/ref');assert.deepEqual(g.next.sourceIds,['signin']);
});
test('internal hosts, credentials, custom ports and non-HTTPS schemes never get fetched',async()=>{
  const f=fixture({});
  for(const value of ['http://127.0.0.1','https://[::1]','localhost','https://server.internal/a','https://a.nip.io/','javascript:alert(1)','https://login:pw@acme.com','https://acme.com:8443','file:///etc/hosts'])
    await assert.rejects(research(value,{fetcher:f.fetcher}),/public HTTPS/);
  assert.deepEqual(f.seen,[]);
});
test('no network results produce a usable uncertainty guide',async()=>{
  const g=await research('Unknown product',{fetcher:async()=>{throw new TypeError('offline');}});
  assert.equal(g.routeLabel,'OAuth unconfirmed');
  assert.ok(g.next.body.includes('official website'));assert.equal(g.evidence.length,0);assert.equal(g.domain,'');
});
