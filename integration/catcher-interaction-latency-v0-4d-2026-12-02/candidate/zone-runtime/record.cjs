'use strict';
const vm=require('node:vm'),C=require('./contract.cjs'),Integrity=require('../runtime/baseline/baseline/upstream/baseline/shared/source-integrity.cjs');
const {P,J}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult,{check}=P,{copy,equal}=J;
const VERSION='professional-detailed-game-record/0.6-target-zone';
function createRecordOwner(producer,{onStage=null}={}){let ticket=null,validationOnly=false,scoringApplications=0;const context=vm.createContext({});
 const fault=stage=>{if(onStage)onStage(stage);};
 function view(record){const s=record.professionalSource,b=s.baseSource;return {id:b.matchId,simulationSeed:b.initializationPolicy.seed,regulationInnings:9,rules:copy(b.rules),rosters:P.rosters(b,true),simulationLog:record.professionalEvents.map(e=>P.statEvent(b,e)),gameRecord:record,scoringSourceContexts:copy(record.professionalScoringContexts)};}
 const authority={checkedConfig(q){const s=C.validateSource(q.professionalSource),b=s.baseSource;check(q.gameId===b.matchId&&q.homeTeamId===b.homeClubId&&q.awayTeamId===b.awayClubId&&q.inningsScheduled===9,'DETAILED_RECORD_CONFIG_MISMATCH');return {...q,rosters:P.rosters(b)};},
 initialize(record,source){record.professionalRecordVersion=VERSION;record.professionalSource=copy(source);record.professionalEvents=[];record.professionalScoringContexts={};},
 append(record,event,q,api){check(ticket&&equal(ticket,event),'DETAILED_RECORD_PRODUCTION_TICKET_REQUIRED');const s=C.validateSource(record.professionalSource);check(record.professionalRecordVersion===VERSION&&equal(q.professionalSource,s),'DETAILED_RECORD_SOURCE_MISMATCH');C.fold(s,[...record.professionalEvents,event],producer,{allowPendingTerminal:true});
  const staged=copy(record),stat=P.statEvent(s.baseSource,event);stat.inning=1;stat.half='上';delete stat.nativeStateAfter;
  const result=api.append(staged,stat,{rosters:P.rosters(s.baseSource,true)});check(result.status==='applied','DETAILED_NATIVE_RECORD_APPEND_FAILED');staged.professionalEvents.push(copy(event));Object.assign(staged.eventRefs.at(-1),{nativePayloadDigest:P.hash(event),detailedSourceDigest:s.digest});
  let scored=staged;
  if(!validationOnly){const input=view(staged);context.OfficialScoring.apply(input,stat);scoringApplications++;scored=input.gameRecord;scored.professionalScoringContexts=input.scoringSourceContexts;if(event.type==='plateAppearance')fault('terminal-after-official-scoring');}
  check(api.issues(scored).length===0,'DETAILED_NATIVE_RECORD_INTEGRITY_FAILED');if(event.type!=='plateAppearance')check(equal(record.playerLines,scored.playerLines)&&equal(record.totals,scored.totals),'NON_TERMINAL_PITCH_CHANGED_STATISTICS');Object.assign(record,scored);return result;},finalize(){throw Error('SINGLE_PA_IS_NOT_GAME_END');},normalize(){throw Error('USE_DETAILED_SNAPSHOT_ADMISSION');}};
 context.ProfessionalRecordProvenance=authority;for(const f of ['match-game-record.js','official-scoring.js'])vm.runInContext(Integrity.readVerified('engine/'+f).toString('utf8'),context,{filename:f});const G=context.MatchGameRecord;
 function create(s){const b=s.baseSource;return G.createGameRecord({matchOrigin:'professionalSeason',professionalSource:copy(s),gameId:b.matchId,homeTeamId:b.homeClubId,awayTeamId:b.awayClubId,inningsScheduled:9});}
 function append(record,event){check(!ticket,'REENTRANT_DETAILED_RECORD');ticket=copy(event);try{return G.recordEvent(record,copy(event),{professionalSource:copy(record.professionalSource)});}finally{ticket=null;}}
 function validate(m){const r=create(m.professionalSource);check(!validationOnly,'REENTRANT_RECORD_VALIDATION');validationOnly=true;try{for(const e of m.detailedEvents)append(r,e);}finally{validationOnly=false;}
  // Detached Native stat projection and stored scorer receipt validation only.
  // OfficialScoring.apply is never called by restore/record validation.
  r.professionalScoringContexts=copy(m.gameRecord.professionalScoringContexts);r.officialScoring=copy(m.gameRecord.officialScoring);check(Object.keys(r.officialScoring.adjustments).length===0,'UNSUPPORTED_SCORER_ADJUSTMENT_FOR_EMPTY_BASE_WALK');for(const e of m.detailedEvents.filter(e=>e.type==='plateAppearance')){const c=r.professionalScoringContexts[e.eventId];check(c&&c.pitcherId===e.participants.pitcher.personId,'TERMINAL_SCORER_PITCHER_CONTEXT_MISMATCH');}
  check(context.OfficialScoring.validate(view(r)).status==='valid','TERMINAL_SCORER_RECEIPT_INVALID');check(equal(r,m.gameRecord),'DETAILED_RECORD_REPLAY_MISMATCH');return true;}
 return Object.freeze({create,append,validate,telemetry:()=>({scoringApplications})});
}
module.exports=Object.freeze({VERSION,createRecordOwner});
