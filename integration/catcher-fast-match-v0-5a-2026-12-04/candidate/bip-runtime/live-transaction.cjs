'use strict';
// Runtime capabilities are process-local identities, never Save fields.
const {P,J}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult;
const {check,hash}=P,{copy,equal,freeze}=J,C=require('./contract.cjs'),A=require('./authority.cjs'),Source=require('./live-source.cjs');
const groups=new WeakMap();let recordScope=null;
function readGroup(token){const g=groups.get(token);check(g&&g.owner.current()===g.handle,'FOREIGN_STALE_OR_CONSUMED_LIVE_GROUP');return g.public;}
function withRecordGroup(token,record,fn){const g=readGroup(token);check(equal(record,g.recordBefore),'LIVE_RECORD_PREFIX_MISMATCH');const prior=recordScope;recordScope={token,record};try{const out=fn();check(!out||typeof out.then!=='function','ASYNC_LIVE_RECORD_SCOPE_FORBIDDEN');return out;}finally{recordScope=prior;}}
function recordEventAllowed(record,event){if(!recordScope)return false;const g=readGroup(recordScope.token),index=g.events.findIndex(e=>equal(e,event));if(index<0)return false;check(record.professionalEvents.length===g.recordBefore.professionalEvents.length+index,'LIVE_RECORD_EVENT_SEQUENCE_MISMATCH');check(equal(record.professionalEvents,g.recordBefore.professionalEvents.concat(g.events.slice(0,index))),'LIVE_RECORD_PREFIX_REWRITTEN');return true;}
function nativeOnly(m){const out=copy(m);delete out.gameRecord;return out;}
function createOwner({producer,terminal,origin,onStage=null}={}){
 let current=null,sourceHandle=null;const handles=new WeakMap(),prepared=new WeakMap(),candidateOnce=require('./candidate-once.cjs').create({cacheAllProduced:true}),counts={admissions:0,stages:0,commits:0};
 const fault=stage=>onStage?.(stage),owner={current:()=>current};
 function admit(match,{recordBefore=match.gameRecord}={}){
  Source.without(()=>{check(match.professionalSource.implementationDigest===require('./integrity.cjs').digest(),'FAST_HANDLE_CURRENT_RUNTIME_REQUIRED');const folded=C.fold(match.professionalSource,match.detailedEvents,producer);check(equal(nativeOnly(folded),nativeOnly(match)),'FAST_HANDLE_NATIVE_ADMISSION_MISMATCH');
   if(match.professionalSource.segmentAdmission){check(match.gameRecord===null,'NATIVE_SEGMENT_RECORD_PLACEHOLDER_REQUIRED');require('../bip-flow-runtime/provenance.cjs').verifyRecord(recordBefore);check(equal(recordBefore.professionalEvents.filter(e=>e.sourceDigest===match.professionalSource.digest),match.detailedEvents),'FAST_HANDLE_MIXED_LEDGER_MISMATCH');}
   else require('./record.cjs').createRecordOwner(producer).validate(match);
  });
  const nextSource=Source.create(match.professionalSource),handle=freeze({}),next={match:freeze(copy(match)),record:freeze(copy(recordBefore))};if(sourceHandle)Source.revoke(sourceHandle);sourceHandle=nextSource;handles.set(handle,next);current=handle;counts.admissions++;return handle;
 }
 function state(handle=current){check(handle===current&&handles.has(handle),'FOREIGN_OR_STALE_VERIFIED_MATCH_HANDLE');return handles.get(handle).match;}
 function run(fn){state();return Source.run(sourceHandle,fn);}
 function stage(handle,q){const m=state(handle),data=handles.get(handle);return run(()=>{
  C.checkCommand(q,m.professionalSource);check(!m.offensivePlateAppearanceState.completed,'DETAILED_PA_COMPLETED_LOCKED');check(q.expectedEventSequence===C.eventSequence(m)&&equal(q.expectedFrame,P.lifecycle.frame(m))&&equal(q.expectedPitchWindow,m.pitchWindow),'STALE_DETAILED_WINDOW_OR_ACTOR');A.admitProduction(m,q,origin);
  const production=candidateOnce(m,q,()=>producer.execute(m.offensivePlateAppearanceState,P.cap(m.professionalSource.baseSource,m.pitchWindow.participants.batter.actorId).plateApproach,m.rng,q));fault('live-after-native-production');
  const event=C.pitchEvent(m,q,production),terminalPitch=production.result.state.completed||production.result.state.awaitingDefense;
  function unsupported(){const error=Error('DETAILED_TERMINAL_SETTLEMENT_NOT_ADMITTED');error.code=error.message;error.productionEvidence=freeze({production:copy(production),event:copy(event)});error.nativeTerminal=freeze({paResult:production.result.state.result,pitchResult:production.result.event?.pitchResult||null,awaitingDefense:production.result.state.awaitingDefense,paId:m.offensivePlateAppearanceState.paIdentity,pitchWindowId:m.pitchWindow.pitchWindowId,sourceDigest:m.professionalSource.digest,commandId:q.commandId,committed:false});throw error;}
  if(terminalPitch&&!require('./terminal.cjs').supported(m,event))unsupported();const events=[event];
  if(terminalPitch){let pa;try{pa=terminal.settle({...copy(m),gameRecord:copy(data.record)},event,q);}catch(error){if(['DETAILED_TERMINAL_SETTLEMENT_NOT_ADMITTED','GROUNDOUT_OUT_ONLY_REQUIRED'].includes(error.message))unsupported();throw error;}events.push(pa);if(pa.result==='out')events.push(require('./terminal.cjs').defenseEvent(pa));}
  const after=C.foldDelta(m,events,producer),nativeAfter=nativeOnly(after);if(m.professionalSource.segmentAdmission)nativeAfter.gameRecord=null;fault('live-after-event-admission');const token=freeze({}),body=freeze({before:m,after:nativeAfter,events:copy(events),source:copy(m.professionalSource),recordBefore:copy(data.record)});groups.set(token,{owner,handle,public:body});counts.stages++;return token;
 });}
 function localGroup(token){const d=groups.get(token);check(d&&d.owner===owner&&d.handle===current,'FOREIGN_OR_STALE_OWNER_LIVE_GROUP');return readGroup(token);}
 function prepareCommit(token,match,record){const g=localGroup(token);check(equal(nativeOnly(match),nativeOnly(g.after)),'LIVE_COMMIT_NATIVE_BODY_MISMATCH');require('./live-record.cjs').assertRecord(token,record);if(g.source.segmentAdmission)check(match.gameRecord===null,'NATIVE_SEGMENT_RECORD_PLACEHOLDER_REQUIRED');else if(Object.hasOwn(match,'gameRecord'))check(equal(match.gameRecord,record),'LIVE_EMBEDDED_RECORD_MISMATCH');const next=freeze({match:copy(match),record:copy(record)}),ticket=freeze({});prepared.set(ticket,{base:current,token,next});return ticket;}
 function installCommit(ticket){const d=prepared.get(ticket);check(d&&d.base===current,'FOREIGN_STALE_OR_CONSUMED_LIVE_COMMIT');prepared.delete(ticket);localGroup(d.token);const nextHandle=freeze({});handles.set(nextHandle,d.next);current=nextHandle;groups.delete(d.token);counts.commits++;return nextHandle;}
 function discard(token){localGroup(token);groups.delete(token);return true;}
 function reset(){if(sourceHandle)Source.revoke(sourceHandle);sourceHandle=null;current=null;}
 return freeze({reset,admit,state,run,stage,prepareCommit,installCommit,discard,handle:()=>current,telemetry:()=>freeze(copy(counts))});
}
module.exports=freeze({createOwner,readGroup,withRecordGroup,recordEventAllowed});
