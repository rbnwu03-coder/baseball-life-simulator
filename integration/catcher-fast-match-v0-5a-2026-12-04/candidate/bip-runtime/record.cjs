'use strict';
const vm=require('node:vm'),C=require('./contract.cjs'),Integrity=require('../runtime/baseline/baseline/upstream/baseline/shared/source-integrity.cjs');
const {P,J}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult,{check}=P,{copy,equal}=J;
const Stat=require('./groundout-identity.cjs');
const VERSION='professional-detailed-game-record/0.9-natural-groundout',Reception=require('../bip-reception-runtime/adapter.cjs'),Identity=require('../bip-reception-runtime/record-identity.cjs');
function createRecordOwner(producer,{onStage=null}={}){let ticket=null,validationOnly=false,scoringApplications=0;const context=vm.createContext({});
 const fault=stage=>{if(onStage)onStage(stage);};
 function view(record){const s=record.professionalSource,b=s.baseSource;return {id:b.matchId,simulationSeed:b.initializationPolicy.seed,regulationInnings:9,rules:copy(b.rules),rosters:P.rosters(b,true),simulationLog:record.professionalEvents.map(e=>Stat.statEvent(b,e)),gameRecord:record,scoringSourceContexts:copy(record.professionalScoringContexts)};}
 const authority={checkedConfig(q){const s=C.validateSource(q.professionalSource),b=s.baseSource;check(q.gameId===b.matchId&&q.homeTeamId===b.homeClubId&&q.awayTeamId===b.awayClubId&&q.inningsScheduled===9,'DETAILED_RECORD_CONFIG_MISMATCH');return {...q,rosters:P.rosters(b)};},
 initialize(record,source){record.professionalRecordVersion=VERSION;record.professionalSource=copy(source);record.professionalEvents=[];record.professionalScoringContexts={};},
 append(record,event,q,api){check(ticket&&equal(ticket,event),'DETAILED_RECORD_PRODUCTION_TICKET_REQUIRED');const s=C.validateSource(record.professionalSource);check(record.professionalRecordVersion===VERSION&&equal(q.professionalSource,s),'DETAILED_RECORD_SOURCE_MISMATCH');if(!require('./live-transaction.cjs').recordEventAllowed(record,event))C.fold(s,[...record.professionalEvents,event],producer,{allowPendingTerminal:true});
  const staged=copy(record),stat=Stat.statEvent(s.baseSource,event);stat.inning=1;stat.half='上';delete stat.nativeStateAfter;if(event.thirdStrikeCatch)stat.thirdStrikeCatch=Identity.receipt(event.thirdStrikeCatch,s.baseSource);
  const result=api.append(staged,stat,{rosters:P.rosters(s.baseSource,true)});check(result.status==='applied','DETAILED_NATIVE_RECORD_APPEND_FAILED');staged.professionalEvents.push(copy(event));Object.assign(staged.eventRefs.at(-1),{nativePayloadDigest:P.hash(event),detailedSourceDigest:s.digest});
  let scored=staged;
  if(!validationOnly){const input=view(staged);context.OfficialScoring.apply(input,stat);scoringApplications++;scored=input.gameRecord;scored.professionalScoringContexts=input.scoringSourceContexts;if(event.type==='plateAppearance')fault('terminal-after-official-scoring');}
  check(api.issues(scored).length===0,'DETAILED_NATIVE_RECORD_INTEGRITY_FAILED');if(!['plateAppearance','flyBallCatchResolution','defensivePlay'].includes(event.type))check(equal(record.playerLines,scored.playerLines)&&equal(record.totals,scored.totals),'NON_TERMINAL_PITCH_CHANGED_STATISTICS');Object.assign(record,scored);return result;},finalize(){throw Error('SINGLE_PA_IS_NOT_GAME_END');},normalize(){throw Error('USE_DETAILED_SNAPSHOT_ADMISSION');}};
 context.ProfessionalRecordProvenance=authority;
 context.DefensiveDecisionThrowFoundation=require('../runtime/baseline/baseline/upstream/baseline/engine/defensive-decision-throw-foundation.js');
 context.TeamRosterFoundation=require('../runtime/baseline/baseline/upstream/baseline/engine/team-roster-foundation.js');context.BattedBallPhysical=require('../runtime/baseline/baseline/upstream/baseline/engine/batted-ball-physical.js');
 Reception.install(context,()=>{check(ticket?.nativeSettlement?.reception,'RECORD_RECEPTION_TICKET_REQUIRED');return Identity.map(ticket.nativeSettlement.reception.admission,ticketSource());});
 function ticketSource(){return ticket.nativeSettlement.reception.admission.participants?currentRecordSource:null;}
 let currentRecordSource=null;
 context.__professionalCatchCredit=(record,event)=>{check(ticket?.thirdStrikeCatch&&currentRecordSource,'RECORD_CATCH_CREDIT_TICKET_REQUIRED');const original=ticket.nativeSettlement.reception;check(original.native.execution.caught&&original.admission.sample===original.native.input.sample&&equal(event.thirdStrikeCatch,Identity.receipt(original.native,currentRecordSource)),'RECORD_ORIGINAL_CATCH_IDENTITY_PROOF_MISMATCH');return true;};
 for(const f of ['match-game-record.js','official-scoring.js']){let code=Integrity.readVerified('engine/'+f).toString('utf8');if(f==='match-game-record.js'){const anchor='physicalApi && input.sample === physicalApi.deterministicUnit("g1-c-third-strike-catch", input.paIdentity, catcher.id)';check(code.split(anchor).length===2,'RECORD_PROFESSIONAL_SAMPLE_IDENTITY_ANCHOR_DRIFT');code=code.replace(anchor,'physicalApi && (input.catcher.source === "professional-world-capability" ? __professionalCatchCredit(record,event) : input.sample === physicalApi.deterministicUnit("g1-c-third-strike-catch", input.paIdentity, catcher.id))');}vm.runInContext(code,context,{filename:f});}const G=context.MatchGameRecord;
 function create(s){const b=s.baseSource;return G.createGameRecord({matchOrigin:'professionalSeason',professionalSource:copy(s),gameId:b.matchId,homeTeamId:b.homeClubId,awayTeamId:b.awayClubId,inningsScheduled:9});}
 function append(record,event){check(!ticket,'REENTRANT_DETAILED_RECORD');ticket=copy(event);currentRecordSource=record.professionalSource.baseSource;try{return G.recordEvent(record,copy(event),{professionalSource:copy(record.professionalSource)});}finally{ticket=null;currentRecordSource=null;}}
 function validate(m){const r=create(m.professionalSource);check(!validationOnly,'REENTRANT_RECORD_VALIDATION');validationOnly=true;try{for(const e of m.detailedEvents)append(r,e);}finally{validationOnly=false;}
  // Detached Native stat projection and stored scorer receipt validation only.
  // OfficialScoring.apply is never called by restore/record validation.
  r.professionalScoringContexts=copy(m.gameRecord.professionalScoringContexts);r.officialScoring=copy(m.gameRecord.officialScoring);check(Object.keys(r.officialScoring.adjustments).length===0,'UNSUPPORTED_SCORER_ADJUSTMENT_FOR_EMPTY_BASE_WALK');for(const e of m.detailedEvents.filter(e=>e.type==='plateAppearance')){const c=r.professionalScoringContexts[e.eventId];check(c&&c.pitcherId===e.participants.pitcher.personId,'TERMINAL_SCORER_PITCHER_CONTEXT_MISMATCH');}
  check(context.OfficialScoring.validate(view(r)).status==='valid','TERMINAL_SCORER_RECEIPT_INVALID');check(equal(r,m.gameRecord),'DETAILED_RECORD_REPLAY_MISMATCH');return true;}
 function appendGroup(before,token){const Live=require('./live-transaction.cjs'),group=Live.readGroup(token),old=group.recordBefore||before.gameRecord;
  check(equal(before,group.before)&&old&&equal(before.gameRecord,old)&&equal(before.professionalSource,group.source),'LIVE_RECORD_BEFORE_MATCH_MISMATCH');
  const next=copy(old);Live.withRecordGroup(token,next,()=>{for(const event of group.events)append(next,event);});
  check(equal(next.professionalEvents,[...old.professionalEvents,...group.events]),'LIVE_RECORD_EVENT_GROUP_MISMATCH');
  check(G.getIntegrityIssues(next).length===0,'LIVE_RECORD_INTEGRITY_FAILED');check(context.OfficialScoring.validate(view(next)).status==='valid','LIVE_RECORD_SCORER_RECEIPT_INVALID');
  if(!group.events.some(e=>['plateAppearance','flyBallCatchResolution','defensivePlay'].includes(e.type)))check(equal(old.playerLines,next.playerLines)&&equal(old.totals,next.totals),'LIVE_NON_TERMINAL_GROUP_CHANGED_STATISTICS');
  return require('./live-record.cjs').certify(token,next);
 }
 return Object.freeze({create,append,appendGroup,validate,telemetry:()=>({scoringApplications})});
}
module.exports=Object.freeze({VERSION,createRecordOwner});
