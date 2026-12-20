'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {createExperience,sha}=require('../../alpha/session.cjs');
const dir=path.resolve(process.argv[2]),baseline=process.argv[3]!=='--verify'&&JSON.parse(fs.readFileSync(process.argv[3]));
async function main(){
 const x=await createExperience({seed:2,directory:fs.mkdtempSync(path.join(os.tmpdir(),'bhp-audit-'))});
 let view=await x.publicView();
 const play=async cmd=>view=await x.execute({...cmd,sessionId:view.alpha.sessionId});
 const commands=baseline.commands.slice(0,15);
 for(const cmd of commands.slice(0,14))await play(cmd);
 assert.equal(view.report.recordDigest,baseline.rows[14].before.record);
 await play({method:'save',id:'audit:save',input:{}});
 const results=[],native=[],changed=[];
 function compare(a,b,path=''){
   if(a===b)return;
   if(a&&b&&typeof a==='object'&&typeof b==='object'){
    for(const k of new Set([...Object.keys(a),...Object.keys(b)]))compare(a[k],b[k],path+'.'+k);
   }else changed.push({path,a,b});
 }
 for(const id of ['rhythm:C:15','variant:C:15']){
  if(results.length)await play({method:'load',id:'audit:restore',input:{}});
  const before=sha(x.inspect()),cmd={...commands[14],id,input:{...commands[14].input,requestId:id}};
  await play(cmd);
  const after=sha(x.inspect()),m=x.inspect().detailedMatch,p=m.detailedEvents.find(e=>e.commandId==='browser:'+id&&e.type==='pitchCountResolved');
  await play(cmd);assert.equal(sha(x.inspect()),after);
  native.push(p.nativePitchEvent);if(native.length===2)compare(...native);
  results.push({physical:sha(p.nativePitchEvent.battedBallPhysicalTruth),action:p.nativePitchEvent.action,pitchResult:p.nativePitchEvent.pitchResult,before,after,cmd,commandId:p.commandId,sequence:m.detailedEvents.map(e=>[e.sequence,e.type,e.eventId]),actorDigest:sha(p.participants),source:p.sourceDigest,rngBefore:p.rngBefore,rngAfter:p.rngAfter,draws:p.draws,native:sha(p.nativePitchEvent),result:m.offensivePlateAppearanceState.result,record:view.report.recordDigest});
  fs.writeFileSync(path.join(dir,'audit.json'),JSON.stringify({changed,platform:process.platform,node:process.version,seed:2,version:require('../../alpha/candidate.cjs').split(path.sep).pop(),results},null,2));
 }
 verify({results,changed});
}
function verify({results,changed}){
 assert.equal(results.length,2);
 // IDs and their authenticated payloads occur inside executionEvidence too.
 // Keep both raw digests and require every differing leaf to be provenance.
 assert.ok(changed.length>0);
 for(const {path,a,b} of changed){
   assert.match(path,/\.pitcherResponse\.(typeAcceptance|targetAcceptance)\.(commandId|payloadDigest)$/);
   if(path.endsWith('.commandId'))assert.deepEqual([a,b],results.map(r=>r.commandId));
   else for(const hash of [a,b])assert.match(hash,/^[0-9a-f]{64}$/);
 }
 for(const key of ['before','sequence','actorDigest','source','rngBefore','rngAfter','draws','action','pitchResult','result'])assert.deepEqual(results[0][key],results[1][key],key);
 const row=JSON.parse(fs.readFileSync(path.join(dir,'C.json'))).rows[14];
 assert.deepEqual(results[0].draws,row.audit.draws);assert.equal(results[0].record,row.after.record);
 console.log('PASS fixed IDs, changed IDs, restore continuation, duplicate');
}
if(process.argv[3]==='--verify')verify(JSON.parse(fs.readFileSync(path.join(dir,'audit.json'))));
else main().catch(e=>{console.error(e);process.exitCode=1});