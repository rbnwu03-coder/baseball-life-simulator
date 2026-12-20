'use strict';
// Replay actual creator-interface commands from a newly recorded Alpha Save.
// No Match checkpoint is installed and no result is supplied to the producer.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),z=require('node:zlib');
const {sha}=require('../../alpha/session.cjs');
const fixture=require('../../integration/catcher-fast-match-v0-5a-2026-12-04/candidate/fixture/prepare-bip.cjs');
async function main(){
 const filename=path.resolve(process.argv[2]||'.alpha/play/alpha-slot.json'),bytes=await fs.readFile(filename);
 const alpha=JSON.parse(filename.endsWith('.gz')?z.gunzipSync(bytes):bytes),slot=JSON.parse(alpha.officialSlot),saved=JSON.parse(slot.record.json),legacy=JSON.parse(saved.legacyJSON);
 assert.equal(saved.flowSnapshot.match.completed,true);assert.equal(saved.runtimeDigest,'b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2');
 const rows=[];
 for(const receipt of Object.values(legacy.snapshot.receipts))rows.push({kind:'pitch',sequence:receipt.eventSequence,receipt});
 for(const receipt of Object.values(saved.flowSnapshot.receipts))rows.push({kind:'automatic',sequence:receipt.eventSequenceBefore,receipt});
 for(const receipt of Object.values(saved.admissionReceipts))rows.push({kind:'admit',sequence:receipt.eventSequence,receipt});
 for(const receipt of Object.values(saved.pitchReceipts))rows.push({kind:'pitch',sequence:receipt.eventSequence,receipt});
 const detailEnd=Math.max(...saved.active.state.detailedEvents.map(e=>e.sequence))+1;
 for(const receipt of Object.values(saved.handoffReceipts))rows.push({kind:'return',sequence:detailEnd,receipt});
 rows.sort((a,b)=>a.sequence-b.sequence||(a.kind==='automatic'?1:-1));
 const host=await fixture.initialize({seed:alpha.seed});let count=0;
 for(const row of rows){
  const q=row.receipt.request;let result;
  if(row.kind==='pitch'){assert.deepEqual(host.commandForPitch(q.commandId,q.catcherIntent,q.requestedPitchType,q.requestedTargetZone),q);result=host.advanceProfessionalDetailedPitch(q);}
  else if(row.kind==='automatic'){assert.deepEqual(host.commandForContinuation(q.commandId),q);result=await host.continueMatch(q);}
  else if(row.kind==='admit'){assert.deepEqual(host.commandForReentry(q.commandId),q);result=await host.beginDetailedSegment(q);}
  else{assert.deepEqual(host.commandForHandoff(q.commandId),q);result=host.handoffDetailedSegment(q);}
  assert.deepEqual(result,row.receipt);count++;if(count%15===0)console.log(JSON.stringify({uiReplayCommands:count}));
 }
 const json=await host.exportJSON();assert.equal(json,slot.record.json);
 const state=host.inspect(),match=state.continuedMatch;
 assert.equal(match.gameRecord.professionalEvents.filter(e=>e.type==='gameEnd').length,1);
 const evidence=path.resolve(process.argv[3]||'docs/game-design/behind-home-plate/integrated-match-alpha-v0-1/evidence');
 await fs.mkdir(evidence,{recursive:true});
 await fs.writeFile(path.join(evidence,'ui-final-save.json.gz'),z.gzipSync(Buffer.from(JSON.stringify(alpha)),{level:9}));
 const report={status:'PASS',input:'Actual browser Alpha Save, original command IDs unchanged',initialization:'Unmodified fixture.initialize(seed), no checkpoint/state/outcome injection',formalCommands:count,everyFormalRequestAndReceiptExact:true,finalNativeSaveBytesExact:true,finalSaveSha256:sha(json),recordSha256:sha(match.gameRecord),scores:match.scores,completed:match.completed,uniqueGameEnd:true,simulationCursor:match.simulationCursor,animation:'UI used 1x/8x/reduced/skip/pause/Save-Load; bare original Owner replay used the identical formal commands without presentation',saveArtifact:'ui-final-save.json.gz'};
 await fs.writeFile(path.join(evidence,'ui-command-replay.json'),JSON.stringify(report,null,2));console.log('PASS_ACTUAL_BROWSER_NATIVE_REPLAY_EXACT');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
