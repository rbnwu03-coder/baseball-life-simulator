'use strict';

// Read-only projection of a trusted, already committed Host inspect snapshot.
// Only pinned metadata and pure validators are read here. This projection never
// constructs a Host, evaluates a pitch, or accesses a sampler.
const {createHash}=require('node:crypto');
const {isDeepStrictEqual}=require('node:util');

const VERSION='professional-catcher-observation/0.6-natural-groundout';
const PROFILE='professional-detailed-pa-initialization/0.9-natural-groundout';
const SOURCE_VERSION='professional-fast-match-first-source/0.5-A';
const EVENT_VERSION='professional-detailed-pitch-event/0.9-natural-groundout';
const RECORD_VERSION='professional-detailed-game-record/0.9-natural-groundout';
const RUNTIME_DIGEST=require('./bip-runtime/integrity.cjs').digest(),R=require('./bip-runtime/repertoire.cjs'),G=require('./bip-runtime/targets.cjs');
const ROLES=Object.freeze(['pitcher','catcher','batter']);
const PITCH_TYPES=Object.freeze(['fastball','slider','changeup','curveball']);
const PITCH_CLASSES=Object.freeze(['hitterPitch','competitiveStrike','edgeStrike','chasePitch','clearBall']);
const PITCH_RESULTS=Object.freeze(['ball','calledStrike','swingingStrike','foul','foulTip','ballInPlay']);
const LEGACY_LOCATIONS=Object.freeze(['middle-middle','outer-middle','outer-low','outer-below','well-outside']);

function check(condition,code){
 if(!condition){const error=new Error(code);error.code=code;throw error;}
}

function deepFreeze(value){
 if(value&&typeof value==='object'){
  for(const item of Object.values(value))deepFreeze(item);
  Object.freeze(value);
 }
 return value;
}

// This hash is applied only after the explicit public-field projection below.
// Private state, receipt digests, source digests and RNG never enter window.id.
function publicDigest(value){
 const canonical=item=>Array.isArray(item)?item.map(canonical):item&&typeof item==='object'
  ?Object.fromEntries(Object.keys(item).sort().map(key=>[key,canonical(item[key])])):item;
 return createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
}

function validId(value){return typeof value==='string'&&value.length>0&&value.length<=512;}
function validCount(value){
 return value&&Number.isSafeInteger(value.balls)&&value.balls>=0&&value.balls<=4
  &&Number.isSafeInteger(value.strikes)&&value.strikes>=0&&value.strikes<=3;
}
function copyCount(value){
 check(validCount(value),'OBSERVATION_COUNT_INVALID');
 return {balls:value.balls,strikes:value.strikes};
}
function sourceReference(event){
 return {kind:'NATIVE_COMMITTED_EVENT',eventId:event.eventId,sequence:event.sequence,record:'GameRecord.professionalEvents'};
}
function validLocation(value){
 return LEGACY_LOCATIONS.includes(value)||typeof value==='string'
  &&/^(inner|middle|outer)-(high|middle|low)-(core|strike|edge|chase|ball)$/.test(value);
}

function projectObservation(state){if(state?.detailedMatch?.professionalSource?.implementationDigest===require('./compat-h.cjs').digest())return require('./compat-h.cjs').load('bip-observation.cjs').projectObservation(state);if(state?.detailedMatch?.professionalSource?.implementationDigest===require('./compat-g.cjs').digest())return require('./compat-g.cjs').load('bip-observation.cjs').projectObservation(state);if(state?.detailedMatch?.professionalSource?.implementationDigest===require('./compat.cjs').digest()&&state.detailedMatch.professionalSource.segmentAdmission)return require('./compat.cjs').load('bip-observation.cjs').projectObservation(state);if(state?.detailedMatch?.professionalSource?.segmentAdmission&&state.detailedMatch.professionalSource.implementationDigest===require('./previous.cjs').digest())return require('./previous.cjs').load('bip-observation.cjs').projectObservation(state);if(!state?.detailedMatch?.professionalSource?.segmentAdmission&&state?.detailedMatch?.professionalSource?.version!==SOURCE_VERSION)return require('./baseline.cjs').load('bip-observation.cjs').projectObservation(state);
 const match=state?.detailedMatch,pa=match?.offensivePlateAppearanceState;
 const source=match?.professionalSource,base=source?.baseSource,record=match?.gameRecord;
 const currentTerminalEventId=source?.segmentAdmission?match.terminalSettlement?.eventId:state.continuedMatch?.detailedHandoff?.terminalEventId;
 check(match&&pa&&source&&base&&record,'OBSERVATION_COMMITTED_RECORD_REQUIRED');
 check(match.profile===PROFILE&&(source.version==='professional-current-frame-detailed-source/0.5-A'||source.version===SOURCE_VERSION)&&source.profile===PROFILE
  &&source.implementationDigest===RUNTIME_DIGEST&&source.eligibility?.classification==='TEST_ONLY'
  &&source.eligibility.productionEligible===false,'OBSERVATION_SOURCE_PROFILE_REQUIRED');
 check(validId(match.id)&&base.matchId===match.id&&record.gameId===match.id&&validId(pa.paIdentity)
  &&Array.isArray(base.actorBindings)&&Array.isArray(state.world?.persons),'OBSERVATION_SCOPE_INVALID');
 check(record.professionalRecordVersion===RECORD_VERSION
  &&(!source.segmentAdmission||record.mixedLedgerVersion==='professional-mixed-match-ledger/1.0'&&record.segmentSources?.some(s=>isDeepStrictEqual(s,source))),'OBSERVATION_RECORD_MISMATCH');

 R.validateBase(source.repertoireAdmission,base);G.validate(source.targetContract,base,source.segmentAdmission);
 const events=match.detailedEvents;
 check(Array.isArray(events)&&events.length>0&&Array.isArray(record.professionalEvents)
  &&Array.isArray(record.eventRefs),'OBSERVATION_COMMITTED_RECORD_REQUIRED');
 // The owner already authenticates/folds the complete events. This comparison
 // checks that both canonical committed ledgers describe the same full group;
 // none of their private fields is copied or hashed into this public DTO.
 check(isDeepStrictEqual(events,record.professionalEvents.filter(e=>e.sourceDigest===source.digest))&&events.every(e=>record.eventRefs.some(r=>r.eventId===e.eventId)),
  'OBSERVATION_RECORD_MISMATCH');
 const receipts=state.detailedReceipts;
 check(receipts&&typeof receipts==='object'&&!Array.isArray(receipts),'OBSERVATION_RECEIPT_REQUIRED');

 const bindings=new Map();
 for(const binding of base.actorBindings){
  check(binding&&validId(binding.actorId)&&validId(binding.personId)&&!bindings.has(binding.actorId),
   'OBSERVATION_PARTICIPANT_BINDING_INVALID');
  bindings.set(binding.actorId,binding);
 }
 const authority=source.catcherAuthority;
 check(authority?.version==='professional-protagonist-catcher-control/0.1'
  &&authority.policy==='WORLD_PROTAGONIST_CURRENT_DEFENSIVE_CATCHER_ONLY'
  &&authority.matchId===match.id&&authority.profile===PROFILE
  &&authority.baseSourceDigest===base.digest&&isDeepStrictEqual(authority.scope,base.scope)
  &&authority.protagonistPersonId===base.protagonistPersonId
  &&authority.catcher?.personId===base.protagonistPersonId
  &&isDeepStrictEqual(authority.catcher,bindings.get(authority.catcher?.actorId))
  &&isDeepStrictEqual(authority.eligibility,source.eligibility)
  &&authority.origin?.version==='trusted-catcher-command-origin/0.1'
  &&authority.origin.channel==='TRUSTED_NODE_HOST'&&authority.origin.principal==='MATCH_PROTAGONIST'
  &&['home','away'].includes(match.defenseTeam)
  &&base.teams?.[match.defenseTeam]?.lineup?.some(slot=>slot.position==='C'&&slot.actorId===authority.catcher.actorId),
  'OBSERVATION_CATCHER_AUTHORITY_REQUIRED');
 const personFor=binding=>{
  const canonical=bindings.get(binding?.actorId);
  check(canonical&&isDeepStrictEqual(canonical,binding),'OBSERVATION_PARTICIPANT_BINDING_INVALID');
  const persons=state.world.persons.filter(person=>person.personId===canonical.personId);
  check(persons.length===1,'OBSERVATION_PARTICIPANT_BINDING_INVALID');
  const name=typeof persons[0].name==='string'&&persons[0].name.length>0?persons[0].name:null;
  return {actorId:canonical.actorId,personId:canonical.personId,name};
 };
 const publicParticipants=participants=>{
  check(participants&&ROLES.every(role=>participants[role]),'OBSERVATION_PARTICIPANT_BINDING_INVALID');
  check(isDeepStrictEqual(participants.catcher,authority.catcher),'OBSERVATION_CATCHER_AUTHORITY_REQUIRED');
  return Object.fromEntries(ROLES.map(role=>[role,personFor(participants[role])]));
 };
 // Read the completed canonical group, never a pending defense proposal. The
 // public summary carries names and completed actions, not samples or raw proof.
 const groundoutSummary=(terminal,defense)=>{
  const execution=terminal?.nativeSettlement?.execution,c=execution?.candidate,actors=c?.context?.capabilities?.actors;
  const roster=match.rosters?.[match.defenseTeam]?.lineup,at=position=>roster?.filter(actor=>actor.defensivePosition===position)||[];
  check(terminal?.result==='out'&&terminal.resolutionMode==='nativeDetailedGroundout'
   &&c?.closed===true&&c.result==='out'&&c.authority==='matchVNextSameBallExecution'
   &&c.context?.batterId===terminal.batterId&&actors?.batterId===terminal.batterId
   &&c.physicalId===terminal.pitchWindowId&&c.context?.physicalId===c.physicalId
   &&at('SS').length===1&&at('1B').length===1&&at('SS')[0].id===actors.shortstopId&&at('1B')[0].id===actors.receiverId
   &&c.opportunity?.primaryPosition==='SS'&&c.opportunity.primaryDefenderId===actors.shortstopId
   &&c.reach?.reached===true&&c.secure?.secured===true&&c.thrown?.throwAttempted===true
   &&c.thrown.throwerId===actors.shortstopId&&c.thrown.receiverId===actors.receiverId&&c.thrown.targetRunnerId===terminal.batterId&&c.thrown.targetBase==='first'
   &&c.received?.ready===true&&c.received.secured===true&&c.received.status==='completed'&&c.received.receiverId===actors.receiverId
   &&c.timing?.contestAvailable===true&&c.timing.timingMargin>0&&c.firstLeg?.runnerResult==='out'&&c.firstLeg.outRecorded===true
   &&c.settlement?.outsBefore===0&&c.settlement.outsAfter===1&&!c.settlement.baseChanges.some(Boolean)
   &&defense?.type==='defensivePlay'&&defense.resolutionMode==='nativeDetailedGroundout'
   &&defense.sequence===terminal.sequence+1&&defense.eventId===match.terminalSettlement?.defenseEventId
   &&defense.physicalIdentity===c.physicalId&&defense.paId===terminal.paId&&defense.pitchWindowId===terminal.pitchWindowId
   &&defense.commandId===terminal.commandId&&defense.payloadDigest===terminal.payloadDigest&&defense.pitchEventId===terminal.pitchEventId
   &&isDeepStrictEqual(defense.participants,terminal.participants)
   &&isDeepStrictEqual(defense.actionFacts,c.actionFacts)&&isDeepStrictEqual(defense.scorerFacts,c.scorerFacts)
   &&isDeepStrictEqual(defense.defensiveAttribution,c.defensiveAttribution),
   'OBSERVATION_GROUNDOUT_GROUP_INVALID');
  const fielder=personFor(bindings.get(actors.shortstopId)),receiver=personFor(bindings.get(actors.receiverId));
  const credit=person=>{const d=record.playerLines[person.personId]?.defense;check(d&&['PO','A','E'].every(key=>Number.isSafeInteger(d[key])),'OBSERVATION_GROUNDOUT_SCORING_REQUIRED');return {PO:d.PO,A:d.A,E:d.E};};
  return {kind:'groundout',fielder:{...fielder,position:'SS',...credit(fielder)},receiver:{...receiver,position:'1B',...credit(receiver)},targetBase:'first',field:'completed',throw:'completed',receive:'completed',runnerResult:'out',source:sourceReference(defense)};
 };

 const opening=events[0],initialReceipt=state.detailedInitializationReceipt;
 check(opening&&opening.type==='detailedPAOpened'&&opening.sequence===(source.segmentAdmission?.startEventSequence||0)
  &&initialReceipt?.eventId===opening.eventId&&initialReceipt.matchId===match.id
  &&initialReceipt.paId===pa.paIdentity&&initialReceipt.commandId===opening.commandId
  &&initialReceipt.sourceDigest===source.digest&&initialReceipt.pitchWindowId===opening.pitchWindowId,
  'OBSERVATION_OPEN_EVENT_REQUIRED');
 check(isDeepStrictEqual(opening.countAfter,{balls:0,strikes:0}),'OBSERVATION_COUNT_INVALID');

 const pitches=[];
 let priorCount=copyCount(opening.countAfter),paOutcome=null,priorEvent=null;
 for(const [index,event]of events.entries()){
  const ref=record.eventRefs.find(ref=>ref.eventId===event.eventId);
  check(event&&ref&&event.version===(source.segmentAdmission?'professional-detailed-segment-event/1.0':EVENT_VERSION)&&event.profile===PROFILE&&event.sequence===(source.segmentAdmission?.startEventSequence||0)+index
   &&event.eventId===match.id+'|detailed|'+event.sequence&&ref.eventId===event.eventId
   &&ref.sequence===event.sequence&&ref.type===event.type,'OBSERVATION_EVENT_SEQUENCE_INVALID');
  check(event.matchId===match.id&&event.paId===pa.paIdentity&&event.sourceDigest===source.digest,
   'OBSERVATION_SCOPE_INVALID');
  const participants=publicParticipants(event.participants);
  check(participants.batter.actorId===pa.batterId,'OBSERVATION_PARTICIPANT_BINDING_INVALID');
  if(index===0){priorEvent=event;continue;}
  if(event.type==='flyBallCatchResolution'||event.type==='defensivePlay'){
   check(paOutcome?.result==='out'&&index===events.length-1&&event.eventId===match.terminalSettlement.defenseEventId,'OBSERVATION_DEFENSE_GROUP_INVALID');
   if(event.type==='defensivePlay')check(paOutcome.defenseKind==='groundout'&&isDeepStrictEqual(paOutcome.defense,groundoutSummary(priorEvent,event)),'OBSERVATION_GROUNDOUT_GROUP_INVALID');
   priorEvent=event;continue;
  }check(!paOutcome,'OBSERVATION_EVENT_GROUP_INVALID');

  const receipt=Object.hasOwn(receipts,event.commandId)?receipts[event.commandId]:null;
  check(receipt&&receipt.commandId===event.commandId&&receipt.sourceDigest===source.digest
   &&receipt.paId===event.paId&&Array.isArray(receipt.eventIds)&&receipt.eventIds.includes(event.eventId),
   'OBSERVATION_RECEIPT_REQUIRED');

  if(event.type==='pitchCountResolved'){
   const native=event.nativePitchEvent,pitch=native?.pitch;
   const terminal=events[index+1]?.type==='plateAppearance'?events[index+1]:null;
   const group=terminal?(terminal.result==='out'?[event.eventId,terminal.eventId,events[index+2]?.eventId]:[event.eventId,terminal.eventId]):[event.eventId];
   check(receipt.eventId===event.eventId&&receipt.eventSequence===event.sequence
    &&isDeepStrictEqual(receipt.eventIds,group)&&receipt.pitchWindowId===event.pitchWindowId,
    'OBSERVATION_EVENT_GROUP_INVALID');
   check(native&&pitch&&native.pitchNumber===pitches.length+1
    &&pitch.pitchId===event.pitchWindowId&&pitch.paIdentity===event.paId
    &&pitch.pitcherId===participants.pitcher.actorId,'OBSERVATION_PITCH_FACT_INVALID');
   check(PITCH_TYPES.includes(pitch.pitchType)&&PITCH_CLASSES.includes(pitch.pitchLocationClass)
    &&Number.isFinite(pitch.velocity)&&pitch.velocity>0&&validLocation(pitch.location)
    &&['take','swing'].includes(native.action)&&PITCH_RESULTS.includes(native.pitchResult),
    'OBSERVATION_PITCH_FACT_INVALID');
   check(isDeepStrictEqual(event.countBefore,priorCount)
    &&isDeepStrictEqual(native.countBefore,event.countBefore)
    &&isDeepStrictEqual(native.countAfter,event.countAfter)
    &&isDeepStrictEqual(receipt.countBefore,event.countBefore)
    &&isDeepStrictEqual(receipt.countAfter,event.countAfter),'OBSERVATION_COUNT_INVALID');
   const calling=event.catcherProvenance?.typeCalling||null;
   check(event.request.requestedPitchType===null?calling===null:calling&&calling.requested.pitchType===event.request.requestedPitchType&&calling.accepted.pitchType===calling.requested.pitchType&&calling.executed.pitchType===pitch.pitchType,'OBSERVATION_TYPE_CAUSALITY_INVALID');
   const targetCalling=G.calling(source,event.request,native);check(isDeepStrictEqual(targetCalling,event.catcherProvenance?.targetCalling||null)&&isDeepStrictEqual(targetCalling,receipt.catcherProvenance?.targetCalling||null),'OBSERVATION_TARGET_CAUSALITY_INVALID');
   pitches.push({
    targetCalling:JSON.parse(JSON.stringify(targetCalling)),
    pitchNumber:native.pitchNumber,eventId:event.eventId,eventSequence:event.sequence,
    matchId:event.matchId,paId:event.paId,pitchWindowId:event.pitchWindowId,participants,
    countBefore:copyCount(event.countBefore),countAfter:copyCount(event.countAfter),
    actualPitch:{pitchType:pitch.pitchType,velocity:pitch.velocity,location:pitch.location,pitchClass:pitch.pitchLocationClass},
    typeCalling:calling?{requestedPitchType:calling.requested.pitchType,acceptedPitchType:calling.accepted.pitchType,executedPitchType:calling.executed.pitchType,acceptancePolicyVersion:calling.accepted.policyVersion,repertoireSourceId:calling.accepted.repertoireSourceId,repertoireRevision:calling.accepted.repertoireRevision}:null,
    batterAction:native.action,pitchResult:native.pitchResult,source:sourceReference(event),
    visibility:{audience:'DEFENSIVE_CATCHER',availableAfterSequence:event.sequence}
   });
   priorCount=copyCount(event.countAfter);
  }else{
   check(event.type==='plateAppearance'&&['walk','strikeout','out','single'].includes(event.result)&& (event.result!=='strikeout'||event.nativeSettlement.reception.native.execution.caught===true&&event.nativeSettlement.reception.native.execution.status==='completed'&&currentTerminalEventId===event.eventId)
    &&(index===events.length-1||event.result==='out'&&index===events.length-2&&(event.resolutionMode==='nativeDetailedGroundout'?!!groundoutSummary(event,events[index+1]):event.nativeSettlement.defense.native.receipt.caught===true)&&currentTerminalEventId===event.eventId)&&priorEvent?.type==='pitchCountResolved'
    &&event.pitchEventId===priorEvent.eventId&&event.commandId===priorEvent.commandId
    &&event.pitchWindowId===priorEvent.pitchWindowId
    &&receipt.terminalEventId===event.eventId&&receipt.terminalResult===event.result
    &&isDeepStrictEqual(event.participants,priorEvent.participants)
    &&isDeepStrictEqual(event.countBefore,priorEvent.countBefore)
    &&isDeepStrictEqual(event.countAfter,priorEvent.countAfter),
    'OBSERVATION_EVENT_GROUP_INVALID');
   paOutcome={result:event.result,eventId:event.eventId,eventSequence:event.sequence,source:sourceReference(event),...(event.resolutionMode==='nativeDetailedGroundout'?{defenseKind:'groundout',defense:groundoutSummary(event,events[index+1])}:{})};
  }
  priorEvent=event;
 }

 check(validCount(match.countState)&&isDeepStrictEqual(copyCount(match.countState),priorCount)
  &&pa.balls===priorCount.balls&&pa.strikes===priorCount.strikes&&pa.pitchNumber===pitches.length,
  'OBSERVATION_COUNT_INVALID');
 check(typeof pa.completed==='boolean'&&typeof pa.resultApplied==='boolean','OBSERVATION_EVENT_GROUP_INVALID');
 const closed=pa.completed===true;
 check(closed===Boolean(paOutcome)&&(!closed||pa.resultApplied===true&&pa.result===paOutcome.result),
  'OBSERVATION_EVENT_GROUP_INVALID');
 const current=closed?events.at(-1).participants:match.pitchWindow?.participants;
 if(closed)check(match.pitchWindow===null,'OBSERVATION_CURRENT_WINDOW_INVALID');
 else check(match.pitchWindow?.paId===pa.paIdentity&&validId(match.pitchWindow.pitchWindowId)
  &&match.pitchWindow.pitchWindowId===pa.paIdentity+'|pitch-'+(pitches.length+1)
  &&match.pitchWindow.pitchNumber===pitches.length+1,'OBSERVATION_CURRENT_WINDOW_INVALID');
 const participants=publicParticipants(current);
 check(participants.batter.actorId===pa.batterId,'OBSERVATION_PARTICIPANT_BINDING_INVALID');
 check(Number.isSafeInteger(match.inning)&&match.inning>=1&&['上','下'].includes(match.half)
  &&Number.isSafeInteger(match.outs)&&match.outs>=0&&match.outs<=3
  &&['home','away'].every(side=>Number.isSafeInteger(match.scores?.[side])&&match.scores[side]>=0)
  &&Array.isArray(match.runners)&&match.runners.length===3,'OBSERVATION_SITUATION_INVALID');
 for(const actor of match.runners.filter(Boolean))check(bindings.has(actor),'OBSERVATION_PARTICIPANT_BINDING_INVALID');

 const window={matchId:match.id,paId:pa.paIdentity,pitchWindowId:closed?null:match.pitchWindow.pitchWindowId,
  throughEventSequence:events.at(-1).sequence,status:closed?'PA_COMPLETED':'OPEN'};
 const dto={
  version:VERSION,eligibility:'TEST_ONLY',productionEligible:false,
  visibility:{audience:'DEFENSIVE_CATCHER',policy:'WORLD_PROTAGONIST_CURRENT_DEFENSIVE_CATCHER_ONLY'},
  source:sourceReference(events.at(-1)),
  window,participants,
  situation:{inning:match.inning,half:match.half,outs:match.outs,
   scores:{home:match.scores.home,away:match.scores.away},count:copyCount(priorCount),runners:match.runners.map(Boolean)},
  pitches,paOutcome,unavailable:['knownBatterCharacteristics','scouting','detailedMovementCues']
 };
 window.id='observation:'+publicDigest(dto);
 return deepFreeze(dto);
}

module.exports=Object.freeze({VERSION,projectObservation});
