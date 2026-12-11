'use strict';
const fs=require('node:fs'),path=require('node:path'),{project,version}=require('./matchup.cjs');
const upstream=path.resolve(__dirname,'../../catcher-commentary-v0-5b-2026-12-05/candidate');
async function createServer(options={}){
 const app=await require(upstream+'/server.cjs').createServer(options),original=app.server.listeners('request')[0];
 const assets=new Map(['app.mjs','matchup.mjs','matchup.css'].map(f=>['/'+f,fs.readFileSync(path.join(__dirname,'public',f))]));
 app.server.removeListener('request',original);app.server.on('request',(req,res)=>{
  if(req.method==='GET'&&['/matchup.mjs','/matchup.css'].includes(req.url)){
   if(req.headers.host!==new URL(app.origin).host||req.headers.origin&&req.headers.origin!==app.origin||req.headers['sec-fetch-site']&&!['same-origin','none'].includes(req.headers['sec-fetch-site'])){res.writeHead(403);res.end();return;}
   res.writeHead(200,{'Content-Type':req.url.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'});res.end(assets.get(req.url));return;
  }
  const end=res.end;res.end=function(chunk,...args){
   if(this.statusCode===200&&req.method==='GET'&&req.url==='/app.mjs')chunk=assets.get('/app.mjs');
   else if(this.statusCode===200&&req.method==='POST'&&req.url.startsWith('/api/')){
    let body;try{body=JSON.parse(String(chunk));}catch{}
    if(body?.view){try{body.matchup=project(app.session.inspectPrivate(),body);}catch(e){body.matchup={version,available:false,reason:e.message};}chunk=JSON.stringify(body);}
   }
   return end.call(this,chunk,...args);
  };return original(req,res);
 });return app;
}
module.exports={createServer};
