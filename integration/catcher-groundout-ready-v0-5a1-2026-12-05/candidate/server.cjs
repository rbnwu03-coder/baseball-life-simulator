'use strict';
// Independent presentation overlay. Every RPC and authority remains with 0.5-A.
const fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../../catcher-fast-match-v0-5a-2026-12-04/candidate');
async function createServer({presentation='candidate',probe=false,...options}={}){
 const app=await require(base+'/bip-server.cjs').createServer(options),original=app.server.listeners('request')[0];
 const assets=new Map(['app.mjs','director.mjs'].map(file=>{const source=fs.readFileSync(presentation==='baseline'?path.join(base,'public',file):path.join(__dirname,'public',file),'utf8');return ['/'+file,Buffer.from(source+(probe&&file==='director.mjs'?'\n'+fs.readFileSync(path.join(__dirname,'../tests/director-probe.mjs'),'utf8'):''))];}));
 app.server.removeListener('request',original);app.server.on('request',(req,res)=>{if(req.method==='GET'&&assets.has(req.url)){const end=res.end;res.end=function(chunk,...args){return end.call(this,this.statusCode===200?assets.get(req.url):chunk,...args);};}return original(req,res);});return app;
}
module.exports={createServer};
