'use strict';
// Additive World authority. The historical 0.3 view is read-only input to the
// existing host seam; only this module owns current schedule/result history.
const A=require('../foundation/professional-world.js');
const R=require('../foundation/professional-roster.js');
const H=require('../foundation/host-seam.js');
const P=require('./provenance.js');
const {J,check,shape,hash,id}=P,{copy,equal,freeze}=J;
const VERSION='professional-world-result-authority/0.1';
const WORLD_VERSION='professional-career-world/0.4';
const RESULT='professional-world-result/0.1',RECEIPT='professional-world-result-receipt/0.1';
const EXTENSIONS=['resultAuthority','results','settlementLedger'];
const COMMAND_FIELDS=['commandId','type','scope','seasonId','scheduleEntryId','matchId','expectedWorldRevision','expectedScheduleRevision','sourceDigest','gameRecordDigest','resultDigest','completionDigest'];
let recordEngine=null;
const verifiedRecords=new Set();
function normalizeRecord(record){
 const digest=hash(record);if(verifiedRecords.has(digest))return;
 recordEngine??=require('./engine.cjs').createEngine();
 const before=copy(recordEngine.bridge.telemetry);
 const normalized=recordEngine.record.normalizeGameRecord(copy(record),{professionalSource:record.professionalSource});
 check(equal(J.copy(normalized),record),'RESULT_RECORD_NORMALIZE_MISMATCH');
 check(equal(before,recordEngine.bridge.telemetry),'RESULT_VALIDATION_CALLED_NATIVE_CALCULATION');
 if(verifiedRecords.size>=32)verifiedRecords.delete(verifiedRecords.values().next().value);
 verifiedRecords.add(digest);
}
function validationTelemetry(){return copy(recordEngine?.bridge.telemetry||{rngCalls:0,eventAppends:0,nativePaCalls:0,lexicalPlayerReads:0});}
function foundation(world){
 check(world?.version===WORLD_VERSION,'UNSUPPORTED_RESULT_WORLD_VERSION');
 const w=copy(world);for(const k of EXTENSIONS)delete w[k];w.version=A.WORLD_VERSION;
 const n=world.resultAuthority.baseSequence;
 w.calendar.events=w.calendar.events.slice(0,n);w.calendar.clock={seasonDay:w.calendar.events.at(-1)?.seasonDay,sequence:n};
 for(const s of w.schedule){s.revisions=s.revisions.filter(r=>r.at.sequence<=n);s.revision=s.revisions.length;}
 return w;
}
function initialize(world){A.validateWorld(world);return {...copy(world),version:WORLD_VERSION,resultAuthority:{version:VERSION,baseSequence:world.calendar.clock.sequence,sourcePins:[]},results:[],settlementLedger:[]};}
function readFoundation(state){return freeze({world:freeze(foundation(state.world)),preparation:freeze(copy(state.preparation))});}
function compile(state,request){return H.createHostSeam({owner:{inspect:()=>readFoundation(state)}}).compile(request);}
function candidateFromMatch(match,hostRequest){
 J.validate(match);check(match.completed===true,match.endingBlocker||'MATCH_NOT_COMPLETED');
 P.validateSource(match.professionalSource);P.validateCompletedMatch(match);
 check(match.id===match.professionalSource.matchId&&equal(match.professionalSource,match.gameRecord.professionalSource)&&equal(match.simulationLog,match.gameRecord.professionalEvents),'MATCH_RECORD_PROVENANCE_MISMATCH');
 check(!match.endingBlocker&&!match.pendingGameSettlement&&!match.pendingHalfInningTermination,'RESULT_HAS_UNRESOLVED_BLOCKER');
 const completion={matchId:match.id,completed:match.completed,settled:match.settled,worldSettlement:match.worldSettlement,gameEnding:copy(match.gameEnding),frame:P.lifecycle.frame(match),rng:{seed:match.simulationSeed,cursor:match.simulationCursor},endingBlocker:match.endingBlocker||null};
 return freeze({hostRequest:copy(hostRequest),gameRecord:copy(match.gameRecord),completion});
}
function validateCandidate(state,candidate){
 J.validate(candidate);shape(candidate,['hostRequest','gameRecord','completion'],'INVALID_RESULT_CANDIDATE');
 const {gameRecord:g,completion:c,hostRequest:q}=candidate,s=g.professionalSource;
 shape(c,['matchId','completed','settled','worldSettlement','gameEnding','frame','rng','endingBlocker'],'INVALID_COMPLETION_EVIDENCE');
 shape(c.rng,['seed','cursor'],'INVALID_COMPLETION_RNG');
 check(c.completed===true,c.endingBlocker||'MATCH_NOT_COMPLETED');
 check(c.settled===false&&!c.endingBlocker&&g.status==='final'&&g.result&&!g.result.tie,'RESULT_NOT_OFFICIAL_FINAL');
 P.validateSource(s);
 P.lifecycle.validateFrame(s,c.frame);
 const w=state.world,b=foundation(w);A.assertScope(b,s.scope);
 check(s.seasonId===b.season.seasonId&&c.matchId===s.matchId&&s.worldVersion===A.WORLD_VERSION,'RESULT_SCOPE_MISMATCH');
 const entry=b.schedule.find(x=>x.scheduleEntryId===s.scheduleEntryId);
 check(entry&&entry.matchId===s.matchId&&entry.revision===s.scheduleRevision,'RESULT_SCHEDULE_SOURCE_MISMATCH');
 check(equal(P.fromInput(compile(state,q),s.initializationPolicy),s),'RESULT_SOURCE_DRIFT');
 const pinned=w.resultAuthority.sourcePins.find(p=>p.matchId===s.matchId&&p.scheduleEntryId===s.scheduleEntryId);
 check(pinned&&pinned.sourceDigest===s.digest&&pinned.ownerInputDigest===s.ownerInputDigest,'RESULT_SOURCE_NOT_ADMITTED');
 // This reuses the formal event fold/scorer/writer. It never resolves a PA or draws RNG.
 normalizeRecord(g);P.verifyRecord(g);
 P.validateCompletedMatch({id:c.matchId,completed:c.completed,settled:c.settled,worldSettlement:c.worldSettlement,gameEnding:c.gameEnding,...copy(c.frame),simulationCursor:c.rng.cursor,gameRecord:g});
 check(c.rng.seed===s.initializationPolicy.seed&&equal(c.frame.scores,g.result.finalScore),'RESULT_MATCH_RECORD_MISMATCH');
 return {source:s,sourceDigest:s.digest,gameRecordDigest:hash(g),resultDigest:hash(g.result),completionDigest:hash(c)};
}
function parseRequest(q){
 J.validate(q);shape(q,COMMAND_FIELDS,'INVALID_SETTLEMENT_COMMAND');A.validateScope(q.scope);
 check(id(q.commandId)&&id(q.seasonId)&&id(q.scheduleEntryId)&&id(q.matchId)&&q.type==='settle-professional-result','INVALID_SETTLEMENT_COMMAND');
 check(Number.isSafeInteger(q.expectedWorldRevision)&&q.expectedWorldRevision>0&&Number.isSafeInteger(q.expectedScheduleRevision)&&q.expectedScheduleRevision>0,'INVALID_EXPECTED_RESULT_REVISION');
 for(const k of ['sourceDigest','gameRecordDigest','resultDigest','completionDigest'])check(typeof q[k]==='string'&&/^[0-9a-f]{64}$/.test(q[k]),'INVALID_RESULT_DIGEST');
}
function command(state,candidate,commandId){const s=candidate.gameRecord.professionalSource,w=state.world,entry=w.schedule.find(x=>x.scheduleEntryId===s.scheduleEntryId);check(entry,'UNKNOWN_RESULT_SCHEDULE');
 return freeze({commandId,type:'settle-professional-result',scope:copy(w.scope),seasonId:w.season.seasonId,scheduleEntryId:s.scheduleEntryId,matchId:s.matchId,expectedWorldRevision:w.calendar.clock.sequence,expectedScheduleRevision:entry.revision,sourceDigest:s.digest,gameRecordDigest:hash(candidate.gameRecord),resultDigest:hash(candidate.gameRecord.result),completionDigest:hash(candidate.completion)});
}
function checkPins(w,q,pins){A.assertScope(w,q.scope);check(q.seasonId===w.season.seasonId&&q.scheduleEntryId===pins.source.scheduleEntryId&&q.matchId===pins.source.matchId,'SETTLEMENT_SCOPE_MISMATCH');
 for(const k of ['sourceDigest','gameRecordDigest','resultDigest','completionDigest'])check(q[k]===pins[k],'SETTLEMENT_PAYLOAD_DIGEST_MISMATCH');
}
function entryFor(w,q){const entry=w.schedule.find(e=>e.scheduleEntryId===q.scheduleEntryId);check(entry&&entry.matchId===q.matchId,'SETTLEMENT_SCHEDULE_MISMATCH');return entry;}
function appendSchedule(w,entry,event,status){const prior=entry.revisions.at(-1);entry.revision++;entry.revisions.push({...copy(prior),revision:entry.revision,eventId:event.eventId,at:{seasonDay:event.seasonDay,sequence:event.sequence},status,reason:event.type});}
function eventFor(w,q){const sequence=w.calendar.clock.sequence+1;
 // Deterministic scoped identity: failed candidates never consume a host ID.
 const eventId='professional-result-event:'+hash({scope:w.scope,sequence,commandId:q.commandId}).slice(0,48);
 check(!w.calendar.events.some(e=>e.eventId===eventId),'RESULT_EVENT_ID_COLLISION');
 return {eventId,sequence,seasonDay:w.calendar.clock.seasonDay,type:q.type,sourceRef:VERSION,request:copy(q),refs:{scheduleEntryId:q.scheduleEntryId,matchId:q.matchId}};
}
function appendEvent(w,e){w.calendar.events.push(e);w.calendar.clock={seasonDay:e.seasonDay,sequence:e.sequence};}
function makeReceipt(w,q,e){return {version:RECEIPT,commandId:q.commandId,scope:copy(q.scope),seasonId:q.seasonId,scheduleEntryId:q.scheduleEntryId,matchId:q.matchId,sourceDigest:q.sourceDigest,gameRecordDigest:q.gameRecordDigest,resultDigest:q.resultDigest,completionDigest:q.completionDigest,eventId:e.eventId,sequence:e.sequence,worldRevisionBefore:q.expectedWorldRevision,worldRevisionAfter:e.sequence,scheduleRevisionBefore:q.expectedScheduleRevision,scheduleRevisionAfter:q.expectedScheduleRevision+1};}
function archive(q,candidate,receipt){return {version:RESULT,scope:copy(q.scope),seasonId:q.seasonId,scheduleEntryId:q.scheduleEntryId,matchId:q.matchId,sourceDigest:q.sourceDigest,gameRecordDigest:q.gameRecordDigest,resultDigest:q.resultDigest,completionDigest:q.completionDigest,hostRequest:copy(candidate.hostRequest),gameRecord:copy(candidate.gameRecord),completion:copy(candidate.completion),historicalIdentityDigest:hash(candidate.gameRecord.professionalSource.actorBindings),settlementEventId:receipt.eventId};}
function applySettlement(w,q,candidate,{fault=()=>{}}={}){
 check(q.expectedWorldRevision===w.calendar.clock.sequence,'STALE_RESULT_WORLD_REVISION');const entry=entryFor(w,q);
 check(q.expectedScheduleRevision===entry.revision,'STALE_RESULT_SCHEDULE_REVISION');
 check(['confirmed','inProgress'].includes(entry.revisions.at(-1).status),'RESULT_SCHEDULE_STATUS_NOT_ADMITTED');
 check(!w.results.some(r=>r.matchId===q.matchId||r.scheduleEntryId===q.scheduleEntryId),'MATCH_RESULT_CONFLICT');
 const e=eventFor(w,q),receipt=makeReceipt(w,q,e);appendSchedule(w,entry,e,'completed');fault('after-schedule');
 w.results.push(archive(q,candidate,receipt));fault('after-result');
 w.settlementLedger.push({commandId:q.commandId,payloadDigest:hash(q),request:copy(q),receipt});fault('after-receipt');
 appendEvent(w,e);fault('after-event');return receipt;
}
function parseStart(q){J.validate(q);shape(q,['commandId','type','scope','seasonId','scheduleEntryId','matchId','expectedWorldRevision','expectedScheduleRevision','sourceDigest','hostRequest','initializationPolicy'],'INVALID_START_COMMAND');A.validateScope(q.scope);
 check(id(q.commandId)&&['start-professional-match','admit-professional-match-source'].includes(q.type)&&id(q.seasonId)&&id(q.matchId)&&id(q.scheduleEntryId),'INVALID_START_COMMAND');}
function applySourceAdmission(state,q){const w=state.world;parseStart(q);check(q.type==='admit-professional-match-source','INVALID_SOURCE_ADMISSION_COMMAND');A.assertScope(w,q.scope);
 check(q.seasonId===w.season.seasonId&&q.expectedWorldRevision===w.calendar.clock.sequence,'STALE_RESULT_WORLD_REVISION');const entry=entryFor(w,q);
 check(entry.revision===q.expectedScheduleRevision&&entry.revisions.at(-1).status==='confirmed','SOURCE_ADMISSION_SCHEDULE_MISMATCH');
 check(!w.resultAuthority.sourcePins.some(p=>p.matchId===q.matchId||p.scheduleEntryId===q.scheduleEntryId),'MATCH_SOURCE_ALREADY_ADMITTED');
 const source=P.fromInput(compile(state,q.hostRequest),q.initializationPolicy);
 check(source.matchId===q.matchId&&source.digest===q.sourceDigest&&source.initializationPolicy.seed<=999983,'SOURCE_ADMISSION_DIGEST_MISMATCH');
 const event=eventFor(w,q);w.resultAuthority.sourcePins.push({matchId:q.matchId,scheduleEntryId:q.scheduleEntryId,sourceDigest:source.digest,ownerInputDigest:source.ownerInputDigest,admissionEventId:event.eventId});appendEvent(w,event);return event;
}
function applyStart(state,q){const w=state.world;parseStart(q);A.assertScope(w,q.scope);check(q.seasonId===w.season.seasonId,'START_SEASON_MISMATCH');
 check(w.calendar.clock.sequence===q.expectedWorldRevision,'STALE_RESULT_WORLD_REVISION');const entry=entryFor(w,q);
 check(entry.revision===q.expectedScheduleRevision,'STALE_RESULT_SCHEDULE_REVISION');check(entry.revisions.at(-1).status==='confirmed','ILLEGAL_RESULT_SCHEDULE_TRANSITION');
 const source=P.fromInput(compile(state,q.hostRequest),q.initializationPolicy);check(source.digest===q.sourceDigest&&source.matchId===q.matchId,'START_SOURCE_DRIFT');
 check(w.resultAuthority.sourcePins.some(p=>p.matchId===q.matchId&&p.sourceDigest===q.sourceDigest),'RESULT_SOURCE_NOT_ADMITTED');
 const e=eventFor(w,q);appendSchedule(w,entry,e,'inProgress');appendEvent(w,e);return e;
}
function validate(state,{expectedScope,sourceBinding}={}){
 J.validate(state);shape(state,['world','preparation'],'INVALID_RESULT_OWNER');const w=state.world;
 shape(w.resultAuthority,['version','baseSequence','sourcePins'],'INVALID_RESULT_AUTHORITY');
 check(w.version===WORLD_VERSION&&w.resultAuthority.version===VERSION,'UNSUPPORTED_RESULT_WORLD_VERSION');
 check(Number.isSafeInteger(w.resultAuthority.baseSequence)&&w.resultAuthority.baseSequence>0&&w.resultAuthority.baseSequence<=w.calendar.clock.sequence,'INVALID_RESULT_BASE_SEQUENCE');
 check(Array.isArray(w.results)&&Array.isArray(w.settlementLedger)&&Array.isArray(w.resultAuthority.sourcePins),'INVALID_RESULT_REGISTRY');
 const b=foundation(w);A.validateWorld(b);if(expectedScope)A.assertScope(b,expectedScope);
 if(sourceBinding)check(equal(b.provenance.sourceBinding,sourceBinding),'SOURCE_BINDING_MISMATCH');
 if(state.preparation!==null)R.validatePreparation(b,state.preparation);
 const replay={world:initialize(b),preparation:copy(state.preparation)};
 for(const e of w.calendar.events.slice(b.calendar.clock.sequence)){
  const q=e.request;check(q&&id(q.commandId)&&!replay.world.calendar.events.some(x=>x.request?.commandId===q.commandId),'DUPLICATE_RESULT_COMMAND_ID');
  if(e.type==='admit-professional-match-source'){const event=applySourceAdmission(replay,q);check(equal(event,e),'RESULT_SOURCE_EVENT_HISTORY_MISMATCH');}
  else if(e.type==='start-professional-match'){const event=applyStart(replay,q);check(equal(event,e),'RESULT_START_EVENT_HISTORY_MISMATCH');}
  else{
   check(e.type==='settle-professional-result','UNSUPPORTED_RESULT_EVENT');parseRequest(q);
   const r=w.results.find(r=>r.matchId===q.matchId&&r.scheduleEntryId===q.scheduleEntryId);check(r,'MISSING_RESULT_ARCHIVE');
   const candidate={hostRequest:r.hostRequest,gameRecord:r.gameRecord,completion:r.completion};checkPins(replay.world,q,validateCandidate(replay,candidate));
   applySettlement(replay.world,q,candidate);check(equal(replay.world.calendar.events.at(-1),e),'SETTLEMENT_EVENT_HISTORY_MISMATCH');
  }
 }
 check(equal(replay.world,w),'RESULT_WORLD_HISTORY_MISMATCH');return true;
}
function settle(state,request,candidate,{fault=()=>{}}={}){
 validate(state);parseRequest(request);const q=copy(request),c=copy(candidate),w=state.world;
 const old=w.calendar.events.find(e=>e.request?.commandId===q.commandId);
 if(old)check(old.type==='settle-professional-result'&&equal(old.request,q),'SETTLEMENT_COMMAND_ID_CONFLICT');
 const existing=w.results.find(r=>r.matchId===q.matchId||r.scheduleEntryId===q.scheduleEntryId);
 if(existing)check(['sourceDigest','gameRecordDigest','resultDigest','completionDigest'].every(k=>existing[k]===q[k]),'MATCH_RESULT_CONFLICT');
 const pins=validateCandidate(state,c);checkPins(w,q,pins);fault('after-admission');
 if(old){const ledger=w.settlementLedger.find(l=>l.commandId===q.commandId);check(ledger,'SETTLEMENT_LEDGER_MISSING');return freeze({created:false,receipt:copy(ledger.receipt),state});}
 const prior=w.results.find(r=>r.matchId===q.matchId||r.scheduleEntryId===q.scheduleEntryId);
 if(prior){
  check(['sourceDigest','gameRecordDigest','resultDigest','completionDigest'].every(k=>prior[k]===q[k])&&equal(prior.hostRequest,c.hostRequest),'MATCH_RESULT_CONFLICT');
  // No new command is admitted for an already settled match. The returned
  // receipt retains the original commandId, including across cold recovery.
  return freeze({created:false,lookupOnly:true,receipt:copy(w.settlementLedger.find(l=>l.receipt.eventId===prior.settlementEventId).receipt),state});
 }
 const next=copy(state),receipt=applySettlement(next.world,q,c,{fault});validate(next);fault('before-install');return freeze({created:true,receipt:copy(receipt),state:freeze(next)});
}
function start(state,request){validate(state);const q=copy(request);parseStart(q);const old=state.world.calendar.events.find(e=>e.request?.commandId===q.commandId);
 if(old){check(equal(old.request,q),'SETTLEMENT_COMMAND_ID_CONFLICT');return {created:false,state,eventId:old.eventId};}
 const next=copy(state),event=q.type==='admit-professional-match-source'?applySourceAdmission(next,q):applyStart(next,q);validate(next);return {created:true,state:freeze(next),eventId:event.eventId};}
module.exports=Object.freeze({VERSION,WORLD_VERSION,RESULT,RECEIPT,A,R,H,P,J,initialize,foundation,readFoundation,compile,candidateFromMatch,validateCandidate,command,validate,settle,start,validationTelemetry});
