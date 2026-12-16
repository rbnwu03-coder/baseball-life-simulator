'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),http=require('node:http');
async function main(){
 const origin=process.argv[2]||'http://127.0.0.1:4301',html=await(await fetch(origin)).text(),token=html.match(/name="session-token" content="([a-f0-9]+)"/)[1];
 const headers={'Content-Type':'application/json','X-Session-Token':token};
 const request=(body,extra={})=>fetch(origin+'/rpc',{method:'POST',headers:{...headers,...extra},body:typeof body==='string'?body:JSON.stringify(body)});
 const before=(await(await request({method:'view'})).json()).data,rows=[];
 async function rejected(name,body,extra,status){const r=await request(body,extra);assert.equal(r.status,status,name);rows.push({name,status});}
 await rejected('missing-token',{method:'view'},{'X-Session-Token':''},403);
 await rejected('foreign-origin',{method:'view'},{Origin:'https://foreign.invalid'},403);
 await rejected('non-json-content-type',{method:'view'},{'Content-Type':'text/plain'},403);
 await rejected('extra-read-field',{method:'view',input:{}},{},400);
 await rejected('unknown-method',{method:'unknown',input:{},id:'http:unknown:method',sessionId:before.alpha.sessionId},{},400);
 await rejected('stale-session',{method:'start',input:{},id:'http:stale:session',sessionId:'foreign-session'},{},400);
 await rejected('oversized-body',' '.repeat(8193),{},413);
 await rejected('unauthorized-pitch-type',{method:'submitCatcherIntent',input:{requestId:'http:illegal:type',viewToken:'0'.repeat(64),catcherIntent:'challenge',requestedPitchType:'curveball',requestedTargetZone:'middle-middle'},id:'http:invalid:type',sessionId:before.alpha.sessionId},{},400);
 for(const url of ['/app.mjs?x=1','/.alpha/play/alpha-slot.json','/unknown']){const r=await fetch(origin+url);assert.equal(r.status,404);rows.push({name:url,status:r.status});}
 const badHost=await new Promise((resolve,reject)=>{const u=new URL(origin),r=http.request({hostname:u.hostname,port:u.port,path:'/',headers:{Host:'foreign.invalid'}},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});r.on('error',reject);r.end();});assert.equal(badHost,403);rows.push({name:'foreign-host',status:badHost});
 const after=(await(await request({method:'view'})).json()).data;assert.deepEqual(after,before);
 const result={status:'PASS',checks:rows,fullPublicProjectionUnchanged:true,recordSha:after.report.recordDigest,privateDataPathsNotServed:true};
 await fs.writeFile('docs/game-design/behind-home-plate/integrated-match-alpha-v0-1/evidence/http.json',JSON.stringify(result,null,2));console.log('PASS_ALPHA_HTTP_GUARDS');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
