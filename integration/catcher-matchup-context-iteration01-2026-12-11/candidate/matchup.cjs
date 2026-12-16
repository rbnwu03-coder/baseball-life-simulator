'use strict';
// Disposable presentation projection. Input is the committed Owner inspection;
// identities are the exact actors already selected by the Owner's public view.
const version='catcher-matchup-context/iteration-01';
const known=(v,values)=>values.includes(v)?v:null;
function project(state,publicView){
 const d=state?.detailedMatch,m=state?.continuedMatch||d,base=d?.professionalSource?.baseSource;
 if(!m||!base||publicView?.view?.matchId!==m.id)throw Error('MATCHUP_MATCH_SOURCE_MISSING');
 const bindings=base.actorBindings||[],caps=base.actorCapabilities||[],people=state.world?.persons||[];
 const person=selected=>{
  const binding=bindings.find(b=>b.actorId===selected?.actorId&&b.personId===selected?.personId);
  if(!binding)return {actorId:null,personId:null,name:null,bats:null,throws:null,source:null};
  const cap=caps.find(c=>c.actorId===binding.actorId&&c.personId===binding.personId&&c.capabilityRevisionId===binding.capabilityRevisionId&&c.registrationRevision===binding.registrationRevision);
  return {actorId:binding.actorId,personId:binding.personId,name:people.find(p=>p.personId===binding.personId)?.name||null,
   bats:known(cap?.raw?.handedness?.bats,['L','R','S']),throws:known(cap?.raw?.handedness?.throws,['L','R']),
   source:cap?{sourceDigest:base.digest,capabilityRevisionId:cap.capabilityRevisionId,sourceEntryId:cap.source?.sourceEntryId||null,sourceType:cap.source?.sourceType||null}:null};
 };
 const batter=person(publicView.overview?.actors?.batter),pitcher=person(publicView.overview?.actors?.pitcher);
 const current=publicView.flow?.handedOff!==true&&batter.actorId===d.offensivePlateAppearanceState?.batterId?d.offensivePlateAppearanceState.paIdentity:null;
 const ledger=state.continuedMatch?'Match.simulationLog':'Match.detailedEvents',events=state.continuedMatch?m.simulationLog:m.detailedEvents;
 const recordIds=new Set((m.gameRecord?.professionalEvents||[]).map(e=>e.eventId)),seen=new Set(),history=[],pitches=[];let prior=-1;
 for(const e of events||[]){
  if((e.matchId||e.professional?.matchId)!==m.id||typeof e.eventId!=='string'||seen.has(e.eventId)||!Number.isSafeInteger(e.sequence)||e.sequence<=prior)throw Error('MATCHUP_EVENT_SCOPE_OR_ORDER');
  seen.add(e.eventId);prior=e.sequence;
  if(!['plateAppearance','pitchCountResolved'].includes(e.type))continue;
  if(!recordIds.has(e.eventId))throw Error('MATCHUP_EVENT_NOT_COMMITTED');
  const actor=e.type==='plateAppearance'?e.batterId:e.participants?.batter?.actorId;
  const binding=bindings.find(b=>b.actorId===actor);
  if(!batter.personId||binding?.personId!==batter.personId)continue;
  if(e.participants?.batter?.personId&&e.participants.batter.personId!==binding.personId)throw Error('MATCHUP_EVENT_PERSON_CONFLICT');
  const source={ledger,record:'GameRecord.professionalEvents',eventId:e.eventId,sequence:e.sequence};
  if(e.type==='plateAppearance'&&(!current||e.paId!==current))history.push({eventId:e.eventId,personId:binding.personId,paId:e.paId||null,inning:e.inning,half:e.half,result:typeof e.result==='string'?e.result:null,kind:e.professional?.commandType==='advanceCompressedPlateAppearance'?'compressed':'detailed',source});
  if(e.type==='pitchCountResolved'&&current&&e.paId===current){const p=e.nativePitchEvent;pitches.push({eventId:e.eventId,personId:binding.personId,paId:current,number:p?.pitchNumber??null,type:p?.pitch?.pitchType??null,result:p?.pitchResult??null,count:e.countAfter?{balls:e.countAfter.balls,strikes:e.countAfter.strikes}:null,source});}
 }
 const line=batter.personId?m.gameRecord?.playerLines?.[batter.personId]?.batting:null,statistics=line?Object.fromEntries(['PA','AB','H','BB','SO'].map(k=>[k,Number.isSafeInteger(line[k])&&line[k]>=0?line[k]:null])):null;
 return {version,available:true,matchId:m.id,batter,pitcher,statistics,history,currentPA:{paId:current,pitches},throughSequence:prior,source:{ledger,record:'GameRecord.professionalEvents',statistics:'GameRecord.playerLines[personId].batting'}};
}
module.exports={version,project};
