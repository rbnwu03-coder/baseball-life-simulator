'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname,previous=path.resolve(root,'../../catcher-groundout-ready-v0-5a1-2026-12-05'),runtime=path.resolve(root,'../../catcher-fast-match-v0-5a-2026-12-04/candidate');
const sha=v=>crypto.createHash('sha256').update(v).digest('hex'),{project}=require('./commentary.cjs');
function assets(){const manifest=JSON.parse(fs.readFileSync(path.join(root,'presentation-manifest.json'),'utf8')),out=new Map();for(const row of manifest.files){const file=path.resolve(root,row.file);if(!file.startsWith(root+path.sep))throw Error('PRESENTATION_PATH_ESCAPE');const bytes=fs.readFileSync(file);if(sha(bytes)!==row.sha256)throw Error('PRESENTATION_SHA_DRIFT:'+row.file);out.set('/'+path.basename(row.file),bytes);}for(const row of manifest.inherited){if(sha(fs.readFileSync(path.join(previous,row.file)))!==row.sha256)throw Error('INHERITED_PRESENTATION_SHA_DRIFT');}if(require(runtime+'/bip-runtime/integrity.cjs').digest()!==manifest.runtimeDigest)throw Error('COMMENTARY_RUNTIME_MISMATCH');return out;}
async function createServer({commentary=true,...options}={}){
 if(options.presentation&&options.presentation!=='candidate')throw Error('A1_PRESENTATION_REQUIRED');
 const overlay=assets(),app=await require(previous+'/candidate/server.cjs').createServer({...options,presentation:'candidate'});if(!commentary)return app;
 const original=app.server.listeners('request')[0],stats={projections:0,projectionMs:0,maxMs:0,gaps:0};
 app.server.removeListener('request',original);app.server.on('request',(req,res)=>{
  if(req.method==='GET'&&['/commentary.mjs','/commentary.css'].includes(req.url)){
   if(req.headers.host!==new URL(app.origin).host||(req.headers.origin&&req.headers.origin!==app.origin)||req.headers['sec-fetch-site']&&!['same-origin','none'].includes(req.headers['sec-fetch-site'])){res.writeHead(403);res.end('Forbidden');return;}
   const bytes=overlay.get(req.url);res.writeHead(200,{'Content-Type':req.url.endsWith('.css')?'text/css; charset=utf-8':'application/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'});res.end(bytes);return;
  }
  const end=res.end;res.end=function(chunk,...args){
   if(this.statusCode===200&&req.method==='GET'&&req.url==='/app.mjs')chunk=overlay.get('/app.mjs');
   else if(this.statusCode===200&&req.method==='POST'&&req.url.startsWith('/api/')){let body;try{body=JSON.parse(String(chunk));}catch{}if(body?.view){const began=performance.now();try{body.commentary=project(app.session.inspectPrivate());}catch(e){stats.gaps++;body.commentary={version:'match-commentary-view/0.5-B',available:false,rows:[],halves:[],scope:'正式播報來源不完整；'+e.message};}const ms=performance.now()-began;stats.projections++;stats.projectionMs+=ms;stats.maxMs=Math.max(stats.maxMs,ms);chunk=JSON.stringify(body);}}
   return end.call(this,chunk,...args);
  };return original(req,res);
 });return {...app,commentaryStatistics:()=>({...stats})};
}
module.exports={createServer};
