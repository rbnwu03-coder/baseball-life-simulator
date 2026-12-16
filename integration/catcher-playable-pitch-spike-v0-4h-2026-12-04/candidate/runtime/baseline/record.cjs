'use strict';
// New version-specific admission around the ORIGINAL MatchGameRecord native
// writer and OfficialScoring. Generic eventRef acceptance is never admission.
const vm=require('node:vm'),C=require('./contract.cjs'),Integrity=require('./baseline/upstream/baseline/shared/source-integrity.cjs');
const {P,J}=require('./baseline/upstream/baseline/portable-runtime.cjs').WorldResult,{check}=P,{copy,equal}=J;
const VERSION='professional-detailed-game-record/0.2';
function createRecordOwner(producer){let ticket=null;const context=vm.createContext({}),authority={
 checkedConfig(q){const s=C.validateSource(q.professionalSource),b=s.baseSource;check(q.gameId===b.matchId&&q.homeTeamId===b.homeClubId&&q.awayTeamId===b.awayClubId&&q.inningsScheduled===9,'DETAILED_RECORD_CONFIG_MISMATCH');return {...q,rosters:P.rosters(b)};},
 initialize(record,source){record.professionalRecordVersion=VERSION;record.professionalSource=copy(source);record.professionalEvents=[];record.professionalScoringContexts={};},
 append(record,event,q,api){check(ticket&&equal(ticket,event),'DETAILED_RECORD_PRODUCTION_TICKET_REQUIRED');const s=C.validateSource(record.professionalSource);check(record.professionalRecordVersion===VERSION&&equal(q.professionalSource,s),'DETAILED_RECORD_SOURCE_MISMATCH');
  C.fold(s,[...record.professionalEvents,event],producer);const staged=copy(record);
  const stat=copy(event);stat.inning=1;stat.half='上';delete stat.nativeStateAfter;delete stat.nativePitchEvent;
  const result=api.append(staged,stat,{rosters:P.rosters(s.baseSource)});check(result.status==='applied','DETAILED_NATIVE_RECORD_APPEND_FAILED');
  staged.professionalEvents.push(copy(event));Object.assign(staged.eventRefs.at(-1),{nativePayloadDigest:P.hash(event),detailedSourceDigest:s.digest});
  const view={id:s.baseSource.matchId,simulationSeed:s.baseSource.initializationPolicy.seed,regulationInnings:9,rules:copy(s.baseSource.rules),rosters:P.rosters(s.baseSource,true),simulationLog:staged.professionalEvents.map(e=>({eventId:e.eventId,sequence:e.sequence,type:e.type,inning:1,half:'上'})),gameRecord:staged,scoringSourceContexts:copy(staged.professionalScoringContexts)};
  context.OfficialScoring.apply(view,stat);const scored=view.gameRecord;scored.professionalScoringContexts=view.scoringSourceContexts;check(api.issues(scored).length===0,'DETAILED_NATIVE_RECORD_INTEGRITY_FAILED');
  check(equal(record.playerLines,scored.playerLines)&&equal(record.totals,scored.totals),'NON_TERMINAL_PITCH_CHANGED_STATISTICS');
  Object.assign(record,scored);return result;},
 finalize(){throw Error('DETAILED_TERMINAL_SETTLEMENT_NOT_ADMITTED');},normalize(){throw Error('USE_DETAILED_SNAPSHOT_ADMISSION');}
 };
 context.ProfessionalRecordProvenance=authority;
 for(const f of ['match-game-record.js','official-scoring.js'])vm.runInContext(Integrity.readVerified('engine/'+f).toString('utf8'),context,{filename:f});
 const G=context.MatchGameRecord;
 function create(s){const b=s.baseSource;return G.createGameRecord({matchOrigin:'professionalSeason',professionalSource:copy(s),gameId:b.matchId,homeTeamId:b.homeClubId,awayTeamId:b.awayClubId,inningsScheduled:9});}
 function append(record,event){check(!ticket,'REENTRANT_DETAILED_RECORD');ticket=copy(event);try{return G.recordEvent(record,copy(event),{professionalSource:copy(record.professionalSource)});}finally{ticket=null;}}
 function replay(s,events){const r=create(s);for(const e of events)append(r,e);return copy(r);}
 function validate(m){check(equal(replay(m.professionalSource,m.detailedEvents),m.gameRecord),'DETAILED_RECORD_REPLAY_MISMATCH');return true;}
 return Object.freeze({create,append,replay,validate});
}
module.exports=Object.freeze({VERSION,createRecordOwner});
