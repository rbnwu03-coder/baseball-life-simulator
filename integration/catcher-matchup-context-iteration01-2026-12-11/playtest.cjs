'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=__dirname,baseline=require('../catcher-playtest-ready-v0-5c-2026-12-05/playtest.cjs');
function verify(){const pins=baseline.verifyBaseline(),manifest=JSON.parse(fs.readFileSync(path.join(root,'presentation-manifest.json'),'utf8')),sha=v=>crypto.createHash('sha256').update(v).digest('hex');assert.equal(manifest.runtimeDigest,pins.runtimeDigest);for(const row of manifest.files){const file=path.resolve(root,row.file);assert.ok(file.startsWith(root+path.sep));assert.equal(sha(fs.readFileSync(file)),row.sha256,'CANDIDATE_SHA_DRIFT:'+row.file);}assert.equal(sha(JSON.stringify(manifest.files)),manifest.presentationDigest);return {...pins,candidatePresentationDigest:manifest.presentationDigest};}
async function startRun({participant,run,port=4297,resume=false,observe=()=>{}}){
 baseline.validate({participant,run,port});const pins=verify(),directory=path.join(root,'.local',participant,run),slot=path.join(directory,'slot'),record=path.join(directory,'run.json');
 if(resume){const old=JSON.parse(fs.readFileSync(record));assert.equal(old.runtimeDigest,pins.runtimeDigest);assert.ok(fs.existsSync(path.join(slot,'test-only-slot.json')),'RESUME_SLOT_REQUIRED');}
 else{fs.mkdirSync(path.dirname(directory),{recursive:true});fs.mkdirSync(directory);fs.mkdirSync(slot);fs.writeFileSync(record,JSON.stringify({version:'matchup-iteration01/1',participant,run,runtimeDigest:pins.runtimeDigest,candidatePresentationDigest:pins.candidatePresentationDigest,baseline:'0.5-C',humanParticipants:0},null,2)+'\n',{flag:'wx'});}
 const app=await require('./candidate/server.cjs').createServer({port,dataDir:slot,observe});
 return {...app,directory,pins};
}
async function main(){const args=process.argv.slice(2);if(args.length===1&&args[0]==='--check'){console.log(JSON.stringify(verify()));return;}
 const o={};for(let i=0;i<args.length;i++){assert.ok(['--participant','--run','--port','--resume'].includes(args[i]));const key=args[i];assert.ok(!Object.hasOwn(o,key));o[key]=key==='--resume'?true:args[++i];}
 const app=await startRun({participant:o['--participant'],run:o['--run'],port:Number(o['--port']||4297),resume:!!o['--resume']});
 console.log('Matchup Iteration 01 Ready: '+app.origin+'/');console.log('Runtime '+app.pins.runtimeDigest);let closing=false;
 const stop=async()=>{if(closing)return;closing=true;const pending=app.close();app.server.closeAllConnections();await pending;process.exit(0);};process.on('SIGINT',stop);process.on('SIGTERM',stop);process.on('message',m=>{if(m.type==='stop')void stop();});
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});module.exports={startRun,verify};
