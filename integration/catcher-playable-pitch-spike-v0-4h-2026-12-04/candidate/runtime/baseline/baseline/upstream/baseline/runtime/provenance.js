'use strict';
// Source validation and identity/stat adapters only. No pitch/PA/result formula.
const {sha}=require('../shared/platform.cjs');
const A=require('../foundation/professional-world.js'),C=require('../foundation/capability-schema.js'),J=A.json;
const approved=J.freeze(require('../foundation/approved-test-sources.json')),Rules=require('../engine/professional-rules.js');
const Scoring=require('../engine/official-scoring.js');
const SOURCE='professional-native-match-source/0.3',EVENT='professional-native-event/0.3',RECORD='professional-game-record/0.3';
const AI=require('../engine/ai-plate-appearance-outcome.js');
const check=(ok,code)=>{if(!ok){const e=Error(code);e.code=code;throw e;}};
const shape=(v,keys,code)=>check(v&&typeof v==='object'&&!Array.isArray(v)&&J.equal(Object.keys(v).sort(),keys.slice().sort()),code);
const id=v=>typeof v==='string'&&v.length>0&&v.length<=160&&!/\s/.test(v)&&v!=='player';
const hash=v=>sha(JSON.stringify(J.canonical(v))),copy=J.copy,freeze=J.freeze;
const positive=v=>Number.isSafeInteger(v)&&v>0,nonnegative=v=>Number.isSafeInteger(v)&&v>=0;
function sourceHash(s){const {digest,...body}=s;return hash(body);}
function binding(s,actorId){const b=s.actorBindings.find(b=>b.actorId===actorId);check(b,'UNKNOWN_PROFESSIONAL_ACTOR');return b;}
function cap(s,actorId){const c=s.actorCapabilities.find(c=>c.actorId===actorId);check(c,'PROFESSIONAL_CAPABILITY_REQUIRED');return c;}
function validateCap(c,b,point){
  check(c.version==='professional-actor-capability/0.1'&&c.schemaVersion===C.VERSION&&c.actorId===b.actorId&&c.personId===b.personId
    &&c.membershipId===b.membershipId&&c.registrationId===b.registrationId&&c.registrationRevision===b.registrationRevision&&c.capabilityRevisionId===b.capabilityRevisionId,'CAPABILITY_BINDING_MISMATCH');
  check(positive(c.capabilityRevision)&&id(c.eventId)&&positive(c.effectiveAt?.sequence)&&positive(c.effectiveAt?.seasonDay)&&c.effectiveAt.sequence<=point.sequence&&c.effectiveAt.seasonDay<=point.seasonDay,'CAPABILITY_EFFECTIVE_SOURCE_INVALID');C.validateData(c.raw);
  const policy=approved.artifacts[c.source?.artifactRef];check(policy&&c.source.sourceType==='TEST_ONLY_FIXTURE'&&policy.artifactVersion===c.source.artifactVersion&&policy.artifactFileSha256===c.source.artifactFileSha256
    &&Object.hasOwn(policy.entries,c.source.sourceEntryId)&&policy.entries[c.source.sourceEntryId]===C.digest(c.raw)&&/^[0-9a-f]{64}$/.test(c.source.contentSha256)&&id(c.source.capabilitySourceId),'CAPABILITY_ARTIFACT_SOURCE_INVALID');
  const d=c.raw,x=d.roster;
  // Verify the existing 4.1 projection; this never generates a match outcome.
  check(J.equal(c.offense,{contact:x.contact,power:x.power,speed:x.speed,discipline:Math.round((x.contact+x.speed)/2)}),'OFFENSE_PROJECTION_MISMATCH');
  check(J.equal(c.defense,{fielding:x.defense,reaction:x.defense,range:x.defense,arm:x.arm,throwing:x.arm,decision:Math.round((x.defense+x.contact)/2),catching:x.defense,mobility:x.speed}),'DEFENSE_PROJECTION_MISMATCH');
  check(J.equal(c.plateApproach,{observe:d.traits.observe,ballSense:d.traits.ballSense,baseballIQ:d.skills.baseballIQ,batting:d.skills.batting,power:x.power,bats:d.handedness.bats}),'PLATE_PROJECTION_MISMATCH');
  check(J.equal(c.pitching,{pitchingQuality:x.pitching,...d.pitchingProfile,sequencingControl:Math.max(1,Math.min(20,d.pitchingProfile.control*2))}),'PITCHING_PROJECTION_MISMATCH');
  check(J.equal(c.baserunning,{speed:x.speed,baseRunning:d.skills.baseRunning})&&J.equal(c.tactical,{batting:x.contact,baseRunning:x.speed,baseballIQ:Math.round((x.contact+x.speed)/2),ballSense:d.traits.ballSense,reaction:d.skills.reaction})&&c.runtimeStateIncluded===false,'RUNNER_TACTICAL_PROJECTION_MISMATCH');
}
function validateSource(s){J.validate(s);shape(s,['version','scope','seasonId','scheduleEntryId','matchId','scheduleRevision','rosterRevisionId','worldPoint','worldVersion','ownerInputDigest','homeClubId','awayClubId','venueId','ruleSetId','rules','teams','actorBindings','actorCapabilities','protagonistPersonId','initializationPolicy','digest'],'PROFESSIONAL_SOURCE_FIELDS_REQUIRED');
  check(s.version===SOURCE&&s.worldVersion==='professional-career-world/0.3','PROFESSIONAL_SOURCE_VERSION_REQUIRED');A.validateScope(s.scope);
  check(['seasonId','scheduleEntryId','matchId','rosterRevisionId','homeClubId','awayClubId','venueId','protagonistPersonId'].every(k=>id(s[k]))&&positive(s.scheduleRevision)&&s.homeClubId!==s.awayClubId,'PROFESSIONAL_IDENTITY_SOURCE_INVALID');
  shape(s.worldPoint,['seasonDay','sequence'],'WORLD_POINT_REQUIRED');check(positive(s.worldPoint.seasonDay)&&positive(s.worldPoint.sequence)&&/^[0-9a-f]{64}$/.test(s.ownerInputDigest),'WORLD_POINT_INVALID');
  Rules.normalize({ruleSetId:s.ruleSetId,rules:s.rules,warning:''});
  shape(s.initializationPolicy,['version','seed','granularity','count','fatigue','mentalProcess'],'RUNTIME_POLICY_REQUIRED');
  check(s.initializationPolicy.version==='professional-native-pa-initialization/0.3'&&positive(s.initializationPolicy.seed)&&s.initializationPolicy.granularity==='PlateAppearance'
    &&s.initializationPolicy.count==='NOT_MODELED_COMPRESSED_PA'&&s.initializationPolicy.fatigue==='NOT_CONSUMED_COMPRESSED_PA'&&s.initializationPolicy.mentalProcess==='NOT_CONSUMED_COMPRESSED_PA','RUNTIME_POLICY_INVALID');
  check(Array.isArray(s.actorBindings)&&Array.isArray(s.actorCapabilities)&&s.actorCapabilities.length===s.actorBindings.length&&s.actorBindings.length>=22,'COMPLETE_PROFESSIONAL_BINDINGS_REQUIRED');
  for(const k of ['actorId','personId','membershipId','registrationId'])check(new Set(s.actorBindings.map(b=>b[k])).size===s.actorBindings.length,'DUPLICATE_PROFESSIONAL_BINDING');
  check(new Set(s.actorCapabilities.map(c=>c.actorId)).size===s.actorBindings.length,'DUPLICATE_CAPABILITY_ACTOR');
  for(const b of s.actorBindings){check(['actorId','personId','membershipId','registrationId','capabilityRevisionId'].every(k=>id(b[k]))&&positive(b.registrationRevision)&&[s.homeClubId,s.awayClubId].includes(b.clubId)&&b.bindingStatus==='RUNTIME_BOUND','INVALID_PROFESSIONAL_BINDING');validateCap(cap(s,b.actorId),b,s.worldPoint);}
  shape(s.teams,['home','away'],'TWO_PROFESSIONAL_TEAMS_REQUIRED');
  const seen=[];for(const side of ['home','away']){const t=s.teams[side];shape(t,['clubId','worldRosterRevisionId','lineup','benchActorIds','removedActorIds'],'INVALID_PROFESSIONAL_TEAM');
    check(t.clubId===(side==='home'?s.homeClubId:s.awayClubId)&&id(t.worldRosterRevisionId)&&Array.isArray(t.lineup)&&t.lineup.length===9&&Array.isArray(t.benchActorIds)&&Array.isArray(t.removedActorIds),'PROFESSIONAL_LINEUP_REQUIRED');
    check(new Set(t.lineup.map(a=>a.position)).size===9&&['P','C','1B','2B','3B','SS','LF','CF','RF'].every(p=>t.lineup.some(a=>a.position===p)),'PROFESSIONAL_POSITION_COVERAGE');
    for(const [i,a]of t.lineup.entries()){shape(a,['slot','actorId','position'],'INVALID_PROFESSIONAL_ASSIGNMENT');const b=binding(s,a.actorId);check(a.slot===i+1&&b.clubId===t.clubId&&b.availability==='available'&&b.eligiblePositions.includes(a.position),'ILLEGAL_PROFESSIONAL_ASSIGNMENT');}
    const all=[...t.lineup.map(a=>a.actorId),...t.benchActorIds,...t.removedActorIds];check(new Set(all).size===all.length&&all.length===s.actorBindings.filter(b=>b.clubId===t.clubId).length&&all.every(a=>binding(s,a).clubId===t.clubId),'PROFESSIONAL_ROSTER_PARTITION');seen.push(...all);
  }
  check(new Set(seen).size===s.actorBindings.length&&s.actorBindings.some(b=>b.personId===s.protagonistPersonId),'PROFESSIONAL_PROTAGONIST_SOURCE_INVALID');
  check(s.digest===sourceHash(s),'PROFESSIONAL_SOURCE_DIGEST_MISMATCH');return true;
}
function fromInput(d,policy){const s={version:SOURCE,scope:copy(d.matchContext.scope),seasonId:d.matchContext.seasonId,scheduleEntryId:d.matchContext.scheduleEntryId,matchId:d.matchContext.matchId,
  scheduleRevision:d.matchContext.scheduleRevision,rosterRevisionId:d.rosterRevisionId,worldPoint:copy(d.firstComputationBoundary.worldPoint),worldVersion:d.worldVersion,ownerInputDigest:hash(d),
  homeClubId:d.rosters.home.clubId,awayClubId:d.rosters.away.clubId,venueId:d.matchContext.venueId,ruleSetId:d.capturedRules.ruleSetId,rules:copy(d.capturedRules.rules),
  teams:Object.fromEntries(['home','away'].map(side=>[side,{clubId:d.rosters[side].clubId,worldRosterRevisionId:d.rosters[side].worldRosterRevisionId,lineup:d.rosters[side].lineup.map(a=>({slot:a.slot,actorId:a.id,position:a.defensivePosition})),benchActorIds:d.rosters[side].bench.map(a=>a.id),removedActorIds:copy(d.rosters[side].removedActorIds)}])),
  actorBindings:d.actorBindings.map(b=>({...copy(b),bindingStatus:'RUNTIME_BOUND'})),actorCapabilities:copy(d.actorCapabilities),protagonistPersonId:d.protagonist.personId,initializationPolicy:copy(policy)};s.digest=sourceHash(s);validateSource(s);return freeze(s);}
function rosters(s,stats=false){return Object.fromEntries(['home','away'].map(side=>{const t=s.teams[side];const actor=(actorId,position='')=>{const b=binding(s,actorId),c=cap(s,actorId);return {id:stats?b.personId:b.actorId,playerId:b.personId,personId:b.personId,
    membershipId:b.membershipId,registrationId:b.registrationId,registrationRevision:b.registrationRevision,capabilityRevisionId:b.capabilityRevisionId,source:'professional-world-capability',capability:copy(c),
    ...copy(c.raw.roster),pitchingProfile:copy(c.raw.pitchingProfile),bats:c.raw.handedness.bats,throws:c.raw.handedness.throws,...(position?{defensivePosition:position}:{})};};
    return [side,{clubId:t.clubId,teamId:t.clubId,worldRosterRevisionId:t.worldRosterRevisionId,lineup:t.lineup.map(a=>({...actor(a.actorId,a.position),slot:a.slot})),bench:t.benchActorIds.map(a=>actor(a)),removedActorIds:copy(t.removedActorIds)}];}));}
function checkedConfig(config){check(config.professionalSource,'PROFESSIONAL_RECORD_SOURCE_REQUIRED');const s=config.professionalSource;validateSource(s);
  check(config.gameId===s.matchId&&config.homeTeamId===s.homeClubId&&config.awayTeamId===s.awayClubId&&config.inningsScheduled===9,'RECORD_CONFIG_SOURCE_MISMATCH');const expected=rosters(s);
  if(config.rosters)check(J.equal(config.rosters,expected),'RECORD_ROSTER_SOURCE_MISMATCH');return {...config,professionalSource:copy(s),rosters:expected};}
function initialize(record,source){record.professionalRecordVersion=RECORD;record.professionalSource=copy(source);record.professionalEvents=[];record.professionalScoringContexts={};}
function validateRecord(record){check(record.professionalRecordVersion===RECORD&&record.professionalSource,'PROFESSIONAL_RECORD_SOURCE_REQUIRED');validateSource(record.professionalSource);const s=record.professionalSource;
  check(record.gameId===s.matchId&&record.homeTeamId===s.homeClubId&&record.awayTeamId===s.awayClubId&&record.inningsScheduled===9&&['active','final'].includes(record.status),'PROFESSIONAL_RECORD_SCOPE_OR_STATUS_INVALID');
  if(record.status==='active')check(record.result===null&&record.finalizedAtEventId===null,'ACTIVE_RECORD_RESULT_INVALID');
  check(Array.isArray(record.professionalEvents)&&record.eventRefs.length===record.professionalEvents.length,'PROFESSIONAL_EVENT_LEDGER_MISMATCH');
  check(J.equal(Object.keys(record.playerLines).sort(),s.actorBindings.map(b=>b.personId).sort()),'PROFESSIONAL_STAT_PERSON_KEYS_REQUIRED');
  for(const [key,line]of Object.entries(record.playerLines))check(key===line.playerId&&s.actorBindings.some(b=>b.personId===key&&b.clubId===line.teamId),'PROFESSIONAL_STAT_LINE_IDENTITY');return s;}
function eventHash(event){return hash(event);}
function validateEvent(s,e){return lifecycle.validateEvent(s,e);}
const identityKeys=new Set(['actorId','batterId','pitcherId','catcherId','runnerId','fielderId','defenderId','playerId','nextBatterId','currentBatterAfter','winningRunnerId']);
const idArrays=new Set(['runners','runnersBefore','runnersAfter','basesBefore','basesAfter','scoringRunnerIds','legalScoringRunnerIds','strandedRunnerIds','invalidatedScoringRunnerIds','stoppedScoringRunnerIds']);
function statEvent(s,e){const value=copy(e);delete value.professional;function visit(v,key){if(identityKeys.has(key)&&typeof v==='string'&&v)return binding(s,v).personId;
    if(Array.isArray(v))return idArrays.has(key)?v.map(x=>x?binding(s,x).personId:x):v.map(x=>visit(x,''));if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,visit(x,k)]));return v;}
  return visit(value,'');}
function scoringView(record){const s=record.professionalSource;return {id:s.matchId,simulationSeed:s.initializationPolicy.seed,regulationInnings:9,rules:copy(s.rules),rosters:rosters(s,true),simulationLog:record.professionalEvents.map(e=>statEvent(s,e)),gameRecord:record,scoringSourceContexts:copy(record.professionalScoringContexts)};}
function append(record,event,context,api){const s=validateRecord(record);check(!context.professionalSource||J.equal(context.professionalSource,s),'APPEND_PROFESSIONAL_SCOPE_MISMATCH');validateEvent(s,event);
  const previous=record.professionalEvents.find(e=>e.eventId===event.eventId);if(previous){check(eventHash(previous)===eventHash(event),'EVENT_ID_PAYLOAD_CONFLICT');return freeze({status:'duplicate',eventId:event.eventId});}
  check(record.status==='active','PROFESSIONAL_RECORD_FINAL_LOCKED');
  check(event.sequence===record.professionalEvents.length,'EVENT_SEQUENCE_MISMATCH');lifecycle.fold(s,[...record.professionalEvents,event],{complete:false});
  const staged=copy(record),result=api.append(staged,statEvent(s,event),{rosters:rosters(s)});check(result.status==='applied','NATIVE_RECORD_APPEND_FAILED');
  staged.professionalEvents.push(copy(event));Object.assign(staged.eventRefs.at(-1),{professional:copy(event.professional),nativePayloadDigest:eventHash(event)});
  const view=scoringView(staged);Scoring.apply(view,statEvent(s,event));const scored=view.gameRecord;scored.professionalScoringContexts=view.scoringSourceContexts;
  validateRecord(scored);check(api.issues(scored).length===0,'PROFESSIONAL_NATIVE_STAT_INTEGRITY_FAILED');
  for(const k of Object.keys(record))delete record[k];Object.assign(record,scored);return result;
}
function normalize(saved,config,api){check(saved?.professionalSource,'PROFESSIONAL_RECORD_SOURCE_REQUIRED');const s=validateRecord(saved);
  if(config.professionalSource)check(J.equal(config.professionalSource,s),'NORMALIZE_PROFESSIONAL_SOURCE_MISMATCH');
  const replay=api.create({matchOrigin:'professionalSeason',gameId:s.matchId,homeTeamId:s.homeClubId,awayTeamId:s.awayClubId,inningsScheduled:9,professionalSource:s});
  lifecycle.fold(s,saved.professionalEvents);for(const e of saved.professionalEvents)api.append(replay,copy(e),{professionalSource:s});
  if(saved.status==='final')api.finalize(replay,{professionalSource:s,professionalEnding:copy(saved.professionalEnding),omittedBottom:saved.professionalEnding.omittedBottom,inningsPlayed:9});
  check(saved.integrity&&typeof saved.integrity.checked==='boolean'&&Array.isArray(saved.integrity.issues)&&saved.integrity.issues.length===0,'PROFESSIONAL_INTEGRITY_FIELDS_INVALID');replay.integrity=copy(saved.integrity);
  check(J.equal(replay,saved),'PROFESSIONAL_RECORD_REPLAY_MISMATCH');verifyRecord(replay);return replay;
}
function verifyRecord(record){const s=validateRecord(record),stream=lifecycle.fold(s,record.professionalEvents);Scoring.validate(scoringView(record));
  check((record.status==='final')===stream.completed,'RECORD_COMPLETION_STATUS_MISMATCH');
  check(record.eventRefs.every((ref,i)=>ref.eventId===record.professionalEvents[i].eventId&&ref.nativePayloadDigest===eventHash(record.professionalEvents[i])),'RECORD_NATIVE_REFERENCE_MISMATCH');
  if(record.status==='final'){
    check(stream.completed&&J.equal(record.professionalEnding,stream.ending)&&record.inningsPlayed===9&&record.finalizedAtEventId===record.professionalEvents.at(-1).eventId,'FINAL_RECORD_ENDING_SOURCE_INVALID');
    const end=stream.ending,winner=end.winner==='home'?s.homeClubId:s.awayClubId,loser=end.winner==='home'?s.awayClubId:s.homeClubId;
    check(J.equal(record.result,{winnerTeamId:winner,loserTeamId:loser,finalScore:{away:stream.frame.scores.away,home:stream.frame.scores.home},tie:false}),'FINAL_RECORD_RESULT_MISMATCH');
    check(record.officialScoring.unresolved.length===0,'OFFICIAL_SCORING_UNRESOLVED_AT_CLOSEOUT');
    const last=record.inningLines.find(l=>l.inning===9);check(last&&(!end.omittedBottom||last.homeRuns===null&&last.homeNotPlayed===true),'OMITTED_BOTTOM_RECORD_INVALID');
  }return stream;
}
function finalize(record,input,api){const s=validateRecord(record),stream=lifecycle.fold(s,record.professionalEvents);shape(input,['professionalSource','professionalEnding','omittedBottom','inningsPlayed'],'PROFESSIONAL_FINALIZE_INPUT_REQUIRED');
  check(J.equal(input.professionalSource,s)&&stream.completed&&J.equal(input.professionalEnding,stream.ending)&&input.inningsPlayed===9&&input.omittedBottom===stream.ending.omittedBottom,'PROFESSIONAL_FINALIZE_SOURCE_INVALID');
  if(record.status==='final'){verifyRecord(record);return freeze({status:'duplicate',record:copy(record)});}
  const candidate=copy(record);candidate.professionalEnding=copy(stream.ending);Scoring.validate(scoringView(candidate));check(candidate.officialScoring.unresolved.length===0,'OFFICIAL_SCORING_UNRESOLVED_AT_CLOSEOUT');
  const result=api.finalize(candidate,{inningsPlayed:9,omittedBottom:input.omittedBottom});verifyRecord(candidate);for(const k of Object.keys(record))delete record[k];Object.assign(record,candidate);return result;
}
function validateCompletedMatch(m){const stream=verifyRecord(m.gameRecord);check(m.completed===true&&m.settled===false&&m.gameEnding?.status==='completed'&&m.worldSettlement==='WORLD_RESULT_SETTLEMENT_NOT_IMPLEMENTED','COMPLETED_MATCH_SETTLEMENT_BOUNDARY_INVALID');
  const expected={...stream.ending,status:'completed'};check(J.equal(m.gameEnding,expected)&&J.equal(lifecycle.frame(m),stream.frame)&&m.simulationCursor===stream.cursor,'COMPLETED_MATCH_NATIVE_ENDING_MISMATCH');return true;
}
const lifecycle=require('./lifecycle.js')({EVENT,J,check,shape,id,hash,binding,rosters,AI});
module.exports=Object.freeze({SOURCE,EVENT,RECORD,J,check,shape,id,hash,sourceHash,fromInput,validateSource,binding,cap,rosters,checkedConfig,initialize,validateRecord,validateEvent,eventHash,statEvent,scoringView,append,normalize,finalize,verifyRecord,validateCompletedMatch,lifecycle});
