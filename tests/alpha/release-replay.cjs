'use strict';
// Compare the v0.2 gameplay transcript with unchanged historical fixtures.
// Container seal differs. The historical byte comparison remains in ui-command-replay.
const fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict');
const root=require('../../alpha/candidate.cjs'),fixture=require(root+'/fixture/prepare-bip.cjs');
const {sha}=require('../../alpha/session.cjs');
const dir='docs/game-design/behind-home-plate/integrated-match-alpha-v0-1/pitch-rhythm/replay/';
async function main(){
 const classic=process.argv[2]==='105',rows=[];
 const expected=JSON.parse(fs.readFileSync(dir+(classic?'package-a':'ui-command-replay')+'.json'));
 if(classic){
  for(const {method,input} of expected.commands){
   const kind=({submitCatcherIntent:'pitch',continueMatch:'automatic',beginDetailedSegment:'admit',returnDetailedSegment:'return'})[method];
   if(kind)rows.push({kind,input});
  }
 }else{
  const alpha=JSON.parse(z.gunzipSync(fs.readFileSync(dir+'ui-final-save.json.gz')));
  const saved=JSON.parse(JSON.parse(alpha.officialSlot).record.json),legacy=JSON.parse(saved.legacyJSON);
  for(const [receipts,kind] of [[legacy.snapshot.receipts,'pitch'],[saved.flowSnapshot.receipts,'automatic'],[saved.admissionReceipts,'admit'],[saved.pitchReceipts,'pitch'],[saved.handoffReceipts,'return']])
   for(const receipt of Object.values(receipts))rows.push({kind,receipt,sequence:kind==='return'?Math.max(...saved.active.state.detailedEvents.map(e=>e.sequence))+1:kind==='automatic'?receipt.eventSequenceBefore:receipt.eventSequence});
  rows.sort((a,b)=>a.sequence-b.sequence||(a.kind==='automatic'?1:-1));
 }
 const h=await fixture.initialize({seed:2});let count=0;
 for(const {kind,input,receipt} of rows){
  const q=receipt?.request||input,id=receipt?q.commandId:'browser:'+q.requestId;
  const [command,submit]={pitch:['commandForPitch','advanceProfessionalDetailedPitch'],automatic:['commandForContinuation','continueMatch'],admit:['commandForReentry','beginDetailedSegment'],return:['commandForHandoff','handoffDetailedSegment']}[kind];
  const request=h[command](id,q.catcherIntent,q.requestedPitchType,q.requestedTargetZone);
  if(receipt)assert.deepEqual(request,q);
  const result=await h[submit](request);
  if(receipt)assert.deepEqual(result,receipt);
  if(++count%10===0)console.log(count);
 }
 const m=h.inspect().continuedMatch;
 assert.equal(count,Number(process.argv[2]));assert.equal(sha(m.gameRecord),expected.recordSha||expected.recordSha256);
 assert.equal(m.gameRecord.professionalEvents.filter(e=>e.type==='gameEnd').length,1);
 console.log('PASS',count,sha(m.gameRecord),m.scores);
}
main().catch(e=>{console.error(e);process.exitCode=1});