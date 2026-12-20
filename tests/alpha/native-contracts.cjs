'use strict';
// Reuses the original 0.5-A regression cases and expected contracts. New Alpha
// code does not redefine terminal results or simulate baseball for these tests.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const product=require('../../alpha/candidate.cjs');
const fixture=require(product+'/fixture/prepare-bip.cjs'),{projectObservation}=require(product+'/bip-observation.cjs');
const {sha,roster}=require('../../alpha/session.cjs');
const evidence=path.resolve(process.argv[2]||path.resolve(__dirname,'../../docs/game-design/behind-home-plate/integrated-match-alpha-v0-2/evidence'));
async function main(){
  await fs.mkdir(evidence,{recursive:true});
  const cases=[];
  for(const [name,seed,intent,count,result]of [['strikeout',1,'expand',5,'strikeout'],['walk',3,'expand',6,'walk'],['cf-flyout',7,'challenge',3,'out'],['ss-groundout',2,'challenge',1,'out']]){
    const h=await fixture.initialize({seed});
    for(let i=1;i<=count;i++)h.advanceProfessionalDetailedPitch(h.commandForPitch('alpha:regression:'+name+':'+i,intent));
    const m=h.inspect().detailedMatch;
    assert.equal(m.offensivePlateAppearanceState.result,result);assert.equal(m.offensivePlateAppearanceState.resultApplied,true);assert.equal(m.outs,result==='walk'?0:1);
    if(name==='ss-groundout')assert.equal(m.detailedEvents.find(e=>e.type==='plateAppearance').resolutionMode,'nativeDetailedGroundout');
    if(name==='cf-flyout')assert.ok(m.detailedEvents.some(e=>e.type==='flyBallCatchResolution'));
    cases.push({name,seed,intent,count,result,recordSha:sha(m.gameRecord),nativeCursor:m.rng.cursor});console.log('PASS_'+name);
  }
  const h=await fixture.initialize({seed:2});
  const initial=sha(h.inspect()),people=roster(h.inspect());
  assert.notDeepEqual(people.away.filter(p=>p.bats==='L'),[]);
  for(const [key,value]of [['requestedPitchType','curveball'],['requestedTargetZone','outside-unknown']]){
    const illegal=structuredClone(h.commandForPitch('alpha:invalid:'+key,'challenge','fastball','middle-middle'));
    illegal[key]=value;assert.throws(()=>h.advanceProfessionalDetailedPitch(illegal));assert.equal(sha(h.inspect()),initial);
  }
  const opening=h.inspect(),prior=projectObservation(opening),oldDTO=JSON.stringify(prior);
  const first=h.commandForPitch('alpha:single:setup','expand','slider','low-away');h.advanceProfessionalDetailedPitch(first);
  const middle=h.inspect(),view=projectObservation(middle);
  assert.equal(view.pitches[0].actualPitch.pitchType,'slider');assert.equal(view.pitches[0].typeCalling.acceptedPitchType,'slider');assert.equal(view.pitches[0].targetCalling.requested.targetZone,'low-away');
  assert.equal(JSON.stringify(projectObservation(opening)),oldDTO);assert.equal(JSON.stringify(prior),oldDTO);
  const q=h.commandForPitch('alpha:single:terminal','challenge','fastball','high-inside'),receipt=h.advanceProfessionalDetailedPitch(q),after=h.inspect(),d=after.detailedMatch,e=d.detailedEvents.find(e=>e.type==='pitchCountResolved'&&e.commandId===q.commandId);
  assert.equal(receipt.terminalResult,'single');assert.equal(e.draws.length,18);assert.deepEqual(d.runners,[e.participants.batter.actorId,null,null]);assert.equal(d.outs,0);
  const bat=d.gameRecord.playerLines[e.participants.batter.personId].batting;
  for(const field of ['PA','AB','H'])assert.equal(bat[field],1);
  const finished=await h.exportJSON(),stateSha=sha(after),telemetry=JSON.stringify(h.telemetry());
  assert.deepEqual(h.advanceProfessionalDetailedPitch(q),receipt);assert.equal(await h.exportJSON(),finished);assert.equal(JSON.stringify(h.telemetry()),telemetry);
  const R=require(product+'/bip-runtime/index.cjs');
  const cold=R.createHost({...h.recoveryContext(),allocateId(){throw Error('RESTORE_ALLOCATION_FORBIDDEN');}});
  await cold.restoreJSON(finished);assert.equal(await cold.exportJSON(),finished);assert.equal(sha(cold.inspect()),stateSha);assert.equal(cold.telemetry().nativePitchCalls,0);assert.equal(cold.telemetry().legacy.nativePitchCalls,0);
  const publicDTO=projectObservation(after);assert.equal(publicDTO.paOutcome.result,'single');assert.doesNotMatch(JSON.stringify(publicDTO),/"(?:rng|draws|recognition|pitcherRuntimeState|propensity)"\s*:/);
  const cap=h.inspect().detailedMatch.professionalSource.baseSource.actorCapabilities;
  const pitches=cap.filter(c=>h.inspect().detailedMatch.professionalSource.baseSource.teams.home.lineup.concat(h.inspect().detailedMatch.professionalSource.baseSource.teams.away.lineup).some(s=>s.position==='P'&&s.actorId===c.actorId));
  assert.equal(pitches.length,2);assert.notDeepEqual(pitches[0].pitching,pitches[1].pitching);
  const result={status:'PASS',originalRegressionCases:cases,naturalSingle:{inputs:[{intent:'expand',type:'slider',target:'low-away'},{intent:'challenge',type:'fastball',target:'high-inside'}],result:'single',draws:18,statistics:{PA:1,AB:1,H:1},coldStateAndBytesExact:true},invalidTypeAndZoneRejectedWithoutMutation:true,legacyChallengeExpandConsumersExercised:true,observationOldSnapshotStable:true,publicHiddenFieldsAbsent:true,admittedAutomaticPitcherCapabilityDifference:true,manualMultiplePitcherRepertoire:'BLOCKED_NO_SOURCE',runtimeDigest:R.integrity.digest()};
  await fs.writeFile(path.join(evidence,'native-contracts.json'),JSON.stringify(result,null,2));console.log('PASS_NATIVE_CONTRACTS_AND_COLD_SINGLE');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
