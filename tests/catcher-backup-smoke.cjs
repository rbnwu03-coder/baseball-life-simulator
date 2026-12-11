'use strict';
// Portable, clone-local startup smoke. Does not import old runs or Save slots.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const root=path.resolve(__dirname,'..'),prefix=root.toLowerCase()+path.sep,readFiles=new Set(),modules=new Set();
const inside=file=>path.resolve(file).toLowerCase().startsWith(prefix),rawRead=fs.readFileSync,rawLoad=Module._load;
fs.readFileSync=function(file,...args){if(typeof file==='string'){assert.ok(inside(file),'SMOKE_READ_OUTSIDE_CHECKOUT');readFiles.add(path.resolve(file));}return rawRead.call(this,file,...args);};
Module._load=function(request,parent,...args){if(!Module.isBuiltin(request)){const file=Module._resolveFilename(request,parent);assert.ok(inside(file),'SMOKE_MODULE_OUTSIDE_CHECKOUT');modules.add(file);}return rawLoad.call(this,request,parent,...args);};
const expected={runtime:'b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2',presentation:'ad7e34e2e7f4fcd0aeb194c6c8395776d47ed0d83175f5c66b2f71bb3501682a'};
(async()=>{
 const args=process.argv.slice(2),serve=args.includes('--serve'),port=Number(args.includes('--port')?args[args.indexOf('--port')+1]:4297),run=args.includes('--run')?args[args.indexOf('--run')+1]:'free-01';
 const entry=require('../integration/catcher-matchup-context-iteration01-2026-12-11/playtest.cjs'),pins=entry.verify();assert.equal(pins.verifiedFiles,360);assert.equal(pins.runtimeDigest,expected.runtime);assert.equal(pins.candidatePresentationDigest,expected.presentation);
 const app=await entry.startRun({participant:'DEV',run,port});let closing=false;
 const close=async()=>{if(closing)return;closing=true;const pending=app.close();app.server.closeAllConnections();await pending;};
 try{const html=await(await fetch(app.origin+'/')).text(),token=html.match(/name="session-token" content="([^"]+)"/)[1],r=await fetch(app.origin+'/api/getView',{method:'POST',headers:{Origin:app.origin,'Content-Type':'application/json','x-session-token':token},body:'{}'});assert.equal(r.status,200);const dto=await r.json();assert.equal(dto.matchup.available,true);assert.equal(dto.view.livePA,true);assert.deepEqual(dto.view.count,{balls:0,strikes:0});assert.equal(dto.matchup.history.length,0);assert.equal(dto.matchup.currentPA.pitches.length,0);assert.equal(dto.matchup.pitcher.throws,'R');assert.equal(dto.matchup.batter.bats,'R');assert.equal(app.session.telemetry().nativePitchCalls,0);
  const assets=['/app.mjs','/app.css','/four-screen.css','/shell.mjs','/director.mjs','/commentary.mjs','/commentary.css','/matchup.mjs','/matchup.css','/stage.svg'];for(const asset of assets)assert.equal((await fetch(app.origin+asset)).status,200,asset);
  const report={status:'PASS',verifiedFiles:360,runtimeDigest:pins.runtimeDigest,presentationDigest:pins.candidatePresentationDigest,normalNewDevRun:true,firstPitchUnsubmitted:true,handedness:{pitcher:dto.matchup.pitcher.throws,batter:dto.matchup.batter.bats},currentBatterHistoryEmpty:true,assets,loadedModuleCount:modules.size,readFileCount:readFiles.size,allApplicationReadsAndModulesInsideCheckout:true};
  fs.writeFileSync(path.join(app.directory,'backup-smoke.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({ready:true,origin:app.origin,report}));if(process.send)process.send({type:'ready',origin:app.origin,report});
  if(serve){for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>close().then(()=>process.exit(0)));process.on('message',m=>{if(m.type==='stop')void close().then(()=>process.exit(0));});}
  else await close();
 }catch(e){await close();throw e;}
})().catch(e=>{console.error(e);process.exitCode=1;});
