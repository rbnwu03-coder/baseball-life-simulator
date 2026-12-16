'use strict';
const W=require('./world-result.cjs'),ResultSave=require('./result-save.cjs');
const Factory=require('./factory.cjs'),S=require('./snapshot.cjs'),{P,J,A,R}=W,{copy,freeze,equal}=J,{check,shape,hash}=P;
const FORMAT='professional-native-session-save/0.1';
const KEYS=['format','scope','sourceBinding','sessionRevision','worldRevision','runtimeRevision','worldState','runtimeSnapshot','settlementObservation','integrity'];
const revision=(world,runtimeRevision,observation)=>world.calendar.clock.sequence+runtimeRevision+(observation.receipt?1:0);
function seal(body){return freeze({...copy(body),integrity:{algorithm:'SHA-256',checksum:hash(body)}});}
function parse(json,context){let e;check(typeof json==='string','SESSION_JSON_REQUIRED');try{e=JSON.parse(json);}catch{throw Error('MALFORMED_SESSION_JSON');}
 J.validate(e);shape(e,KEYS,'INVALID_SESSION_ENVELOPE');check(e.format===FORMAT,'UNSUPPORTED_SESSION_FORMAT');
 shape(e.integrity,['algorithm','checksum'],'INVALID_SESSION_INTEGRITY');const {integrity,...body}=e;
 check(integrity.algorithm==='SHA-256'&&hash(body)===integrity.checksum,'SESSION_CHECKSUM_MISMATCH');
 check(equal(e.scope,context.expectedScope)&&equal(e.sourceBinding,context.sourceBinding),'SESSION_CONTEXT_MISMATCH');
 W.validate(e.worldState,context);shape(e.settlementObservation,['receipt','pendingCommand'],'INVALID_SETTLEMENT_OBSERVATION');
 check(e.worldRevision===e.worldState.world.calendar.clock.sequence&&e.runtimeRevision===e.runtimeSnapshot.revision&&e.sessionRevision===revision(e.worldState.world,e.runtimeRevision,e.settlementObservation),'SESSION_REVISION_MISMATCH');
 check(equal(e.runtimeSnapshot.scope,e.scope),'SESSION_RUNTIME_SCOPE_MISMATCH');return freeze(e);
}
function extension(oldState,newState,matchId,{settlementOnly=false}={}){
 W.validate(newState);check(equal(W.foundation(oldState.world),W.foundation(newState.world))&&equal(oldState.preparation,newState.preparation),'RECOVERY_WORLD_FOUNDATION_DIVERGED');
 const a=oldState.world.calendar.events,b=newState.world.calendar.events;
 check(b.length>=a.length&&equal(b.slice(0,a.length),a),'RECOVERY_WORLD_HISTORY_DIVERGED');
 if(settlementOnly)check(b.slice(a.length).every(e=>e.type==='settle-professional-result'&&e.refs.matchId===matchId)&&b.length-a.length<=1,'RECOVERY_WORLD_VERSION_AMBIGUOUS');
}
function knownReceipt(worldState,raw,request){const m=raw.inspect();if(!m.completed)return null;
 const c=W.candidateFromMatch(m,request),pins=W.validateCandidate(worldState,c),w=worldState.world;
 const result=w.results.find(r=>r.matchId===m.id);if(!result)return null;
 for(const k of ['sourceDigest','gameRecordDigest','resultDigest','completionDigest'])check(result[k]===pins[k],'RECOVERY_RESULT_CONFLICT');
 check(equal(result.gameRecord,m.gameRecord),'RECOVERY_ARCHIVE_CONFLICT');
 return copy(w.settlementLedger.find(l=>l.receipt.matchId===m.id).receipt);
}
function validateObservation(state,raw,request,observation){const m=raw.inspect(),receipt=knownReceipt(state,raw,request);
 if(!m.completed){check(!state.world.results.some(r=>r.matchId===m.id),'RECOVERY_WORLD_AHEAD_OF_RUNTIME');check(observation.receipt===null&&observation.pendingCommand===null,'ACTIVE_RUNTIME_HAS_SETTLEMENT_OBSERVATION');return null;}
 if(observation.receipt!==null)check(receipt&&equal(receipt,observation.receipt),'RECOVERY_WORLD_RECEIPT_MISMATCH');
 if(observation.pendingCommand!==null){const q=observation.pendingCommand,c=W.candidateFromMatch(m,request);
  if(receipt){const ledger=state.world.settlementLedger.find(l=>l.receipt.matchId===m.id);check(equal(q,ledger.request),'RECOVERY_PENDING_SETTLEMENT_CONFLICT');}
  else check(equal(q,W.command(state,c,q.commandId)),'RECOVERY_PENDING_SETTLEMENT_CONFLICT');
 }
 return receipt;
}
function createHost({expectedScope,sourceBinding,allocateId,testOnlyFault=null,nativeFault=null}={}){
 A.validateScope(expectedScope);A.validateBinding(sourceBinding);const context=freeze({expectedScope:copy(expectedScope),sourceBinding:copy(sourceBinding)});
 let live=null,busy=false;
 const current=()=>{check(live!==null,'SESSION_NOT_INITIALIZED');return live;};
 const fault=stage=>{if(testOnlyFault)testOnlyFault(freeze({classification:'TEST_ONLY_ABORT_NO_CANDIDATE_ACCESS',stage}));};
 function mutate(fn){check(!busy,'REENTRANT_SESSION_OPERATION');busy=true;try{return fn();}finally{busy=false;}}
 function worldState(){return current().worldState;}
 function foundationOpen(){const w=worldState().world;check(w.calendar.clock.sequence===w.resultAuthority.baseSequence,'RESULT_FOUNDATION_PHASE_CLOSED');}
 function installWorld(next){W.validate(next,context);live={...current(),worldState:freeze(next)};}
 function newGame(setup,{creationSourceRef}={}){return mutate(()=>{check(live===null,'SESSION_ALREADY_INITIALIZED');const w=A.createWorld({scope:expectedScope,sourceBinding,setup,creationSourceRef,allocateId});live={worldState:freeze({world:W.initialize(w),preparation:null}),raw:null,factory:null,request:null,observation:freeze({receipt:null,pendingCommand:null})};return inspect();});}
 function dispatchWorld(q){return mutate(()=>{foundationOpen();const r=A.execute(W.foundation(worldState().world),copy(q),{allocateId});if(r.created)installWorld({world:W.initialize(r.world),preparation:worldState().preparation});return freeze({created:r.created,eventId:r.eventId});});}
 function prepare(q){return mutate(()=>{foundationOpen();check(worldState().preparation===null,'PREPARATION_ALREADY_EXISTS');const p=R.createPreparation(W.foundation(worldState().world),{...copy(q),allocateId});installWorld({world:worldState().world,preparation:p});return copy(p);});}
 function factoryFor(read){return Factory.createFactory({owner:{inspect:()=>W.readFoundation(read())},testOnlyFault:nativeFault});}
 function createRuntime({request,compiled,seed}={}){return mutate(()=>{const state=current(),input=compiled||W.compile(state.worldState,request);
  if(state.raw){check(equal(state.request,request)&&state.raw.inspect().simulationSeed===seed&&equal(W.compile(state.worldState,request),input),'SESSION_RUNTIME_INITIALIZATION_CONFLICT');return facade(state.raw);}
  check(state.worldState.world.resultAuthority.sourcePins.length===0,'RESTORE_PATH_REQUIRED');
  const f=factoryFor(worldState),raw=f.create({request,compiled:input,seed}),m=raw.inspect(),s=m.professionalSource,w=worldState().world,entry=w.schedule.find(e=>e.matchId===m.id);
  const q={commandId:'admit-source:'+s.digest,type:'admit-professional-match-source',scope:copy(w.scope),seasonId:w.season.seasonId,scheduleEntryId:s.scheduleEntryId,matchId:m.id,expectedWorldRevision:w.calendar.clock.sequence,expectedScheduleRevision:entry.revision,sourceDigest:s.digest,hostRequest:copy(request),initializationPolicy:copy(s.initializationPolicy)};
  const admitted=W.start(state.worldState,q);fault('create-before-install');live={...state,worldState:admitted.state,raw,factory:f,request:freeze(copy(request))};return facade(raw);
 });}
 function inspect(){if(!live)return null;const state=live;
  return freeze({world:copy(state.worldState.world),preparation:copy(state.worldState.preparation),match:state.raw?state.raw.inspect():null,receipts:state.raw?state.raw.receipts():null,expectedState:state.raw?state.raw.expectedState():null,settlementObservation:copy(state.observation),sessionRevision:revision(state.worldState.world,state.raw?Object.keys(state.raw.receipts()).length:0,state.observation)});
 }
 const facades=new WeakMap();
 function facade(raw){if(facades.has(raw))return facades.get(raw);
  const active=()=>{check(current().raw===raw,'STALE_RUNTIME_HANDLE');return current();};
  const candidate=()=>W.candidateFromMatch(raw.inspect(),active().request);
  function submit(q){return mutate(()=>{active();return raw.submit(q);});}
  function command(id){active();return W.command(worldState(),candidate(),id);}
  function reconcile(){return mutate(()=>{const state=active(),known=knownReceipt(state.worldState,raw,state.request);if(known)live={...state,observation:freeze({receipt:known,pendingCommand:null})};return known;});}
  function submitResult(q){return mutate(()=>{const state=active(),c=candidate(),r=W.settle(state.worldState,q,c,{fault});
   const canonical=r.state.world.settlementLedger.find(l=>l.receipt.matchId===raw.inspect().id).request;
   live={...state,worldState:r.state,observation:freeze({receipt:state.observation.receipt,pendingCommand:copy(canonical)})};
   fault('world-installed-before-runtime-receipt');
   const known=knownReceipt(live.worldState,raw,live.request);check(known&&equal(known,r.receipt),'UNVERIFIABLE_WORLD_RECEIPT');
   live={...live,observation:freeze({receipt:known,pendingCommand:null})};return freeze({created:r.created,receipt:copy(known)});
  });}
  function markInProgress(id){return mutate(()=>{const state=active(),m=raw.inspect(),w=state.worldState.world,entry=w.schedule.find(e=>e.matchId===m.id),s=m.professionalSource;
   const r=W.start(state.worldState,{commandId:id,type:'start-professional-match',scope:copy(w.scope),seasonId:w.season.seasonId,scheduleEntryId:entry.scheduleEntryId,matchId:m.id,expectedWorldRevision:w.calendar.clock.sequence,expectedScheduleRevision:entry.revision,sourceDigest:s.digest,hostRequest:copy(state.request),initializationPolicy:copy(s.initializationPolicy)});if(r.created)installWorld(r.state);return freeze({created:r.created,eventId:r.eventId});
  });}
  const api=Object.freeze({inspect:()=>{active();return raw.inspect();},receipts:()=>{active();return raw.receipts();},expectedState:()=>{active();return raw.expectedState();},preflight:q=>{active();return raw.preflight(q);},verify:()=>{active();return raw.verify();},telemetry:()=>{active();return raw.telemetry();},submit,resultCandidate:candidate,settlementCommand:command,submitResult,recoverReceipt:reconcile,markInProgress,
   snapshot:()=>mutate(()=>{active();return raw.snapshot();}),settlementStatus:()=>{const state=active();return freeze({completed:raw.inspect().completed,settled:!!state.observation.receipt,receipt:copy(state.observation.receipt)});}});
  facades.set(raw,api);return api;
 }
 function capture(){const state=current();check(state.raw,'NATIVE_RUNTIME_REQUIRED');const snapshot=state.raw.snapshot();validateObservation(state.worldState,state.raw,state.request,state.observation);
  const body={format:FORMAT,scope:copy(expectedScope),sourceBinding:copy(sourceBinding),sessionRevision:revision(state.worldState.world,snapshot.revision,state.observation),worldRevision:state.worldState.world.calendar.clock.sequence,runtimeRevision:snapshot.revision,worldState:copy(state.worldState),runtimeSnapshot:snapshot,settlementObservation:copy(state.observation)};
  fault('session-captured-before-serialization');return seal(body);
 }
 function exportJSON(){return mutate(()=>JSON.stringify(capture()));}
 function restoreJSON(json,{worldJSON=null}={}){return mutate(()=>{
  const e=parse(json,context);let target=e.worldState;
  if(worldJSON!==null){target=ResultSave.admit(worldJSON,context);extension(e.worldState,target,e.runtimeSnapshot.matchId,{settlementOnly:true});}
  let reader=()=>target;const factory=factoryFor(()=>reader());
  const raw=factory.restore({snapshot:e.runtimeSnapshot,worldSource:target,expectedScope});
  // Validate the original observation against its own saved World before reconciliation.
  validateObservation(e.worldState,raw,e.runtimeSnapshot.request,e.settlementObservation);
  const known=validateObservation(target,raw,e.runtimeSnapshot.request,e.settlementObservation);
  const observation=known?freeze({receipt:known,pendingCommand:null}):e.settlementObservation;
  if(live){check(live.raw&&live.raw.inspect().professionalSource.digest===raw.inspect().professionalSource.digest,'RECOVERY_LIVE_SOURCE_CONFLICT');extension(live.worldState,target,e.runtimeSnapshot.matchId);
   const old=live.raw.inspect().simulationLog,next=raw.inspect().simulationLog;
   check(next.length>=old.length&&equal(next.slice(0,old.length),old),'STALE_SESSION_RUNTIME');
   check(revision(target.world,e.runtimeRevision,observation)>=revision(live.worldState.world,Object.keys(live.raw.receipts()).length,live.observation),'STALE_SESSION_REVISION');
   if(live.observation.receipt)check(equal(live.observation.receipt,observation.receipt),'RECOVERY_RECEIPT_ROLLBACK');
  }
  fault('restore-before-install');const next={worldState:freeze(copy(target)),raw,factory,request:e.runtimeSnapshot.request,observation};
  live=next;reader=worldState;
  return freeze({status:'restored',reconciled:!equal(observation,e.settlementObservation)||!equal(target,e.worldState),receipt:copy(observation.receipt),telemetry:factory.restoreTelemetry()});
 });}
 function saveToStore(store,{commandId,expectedCommitDigest}={}){return mutate(()=>{const json=JSON.stringify(capture());return store.commit({commandId,expectedCommitDigest,json});});}
 function loadFromStore(store,options){return restoreJSON(store.read().json,options);}
 return Object.freeze({newGame,dispatchWorld,prepare,createRuntime,inspect,scope:()=>freeze(copy(expectedScope)),runtime:()=>{check(current().raw,'NATIVE_RUNTIME_REQUIRED');return facade(live.raw);},exportJSON,restoreJSON,saveToStore,loadFromStore,
  exportWorldJSON:()=>ResultSave.encode(worldState(),context),restoreTelemetry:()=>current().factory?.restoreTelemetry()||null});
}
function verifyJSON(json,context){const host=createHost({...context,allocateId(){throw Error('VALIDATION_ID_ALLOCATION_FORBIDDEN');}});const report=host.restoreJSON(json);return freeze({status:'PASS',telemetry:report.telemetry});}
module.exports=Object.freeze({FORMAT,KEYS,createHost,parse,seal,revision,extension,verifyJSON});
