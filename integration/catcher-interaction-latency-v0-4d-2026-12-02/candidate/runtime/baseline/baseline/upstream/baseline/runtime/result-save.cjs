'use strict';
const W=require('./world-result.cjs'),{J,P,A,R}=W,{copy,freeze,equal}=J,{check,shape,hash}=P;
const FORMAT='professional-world-result-save/0.4';
const NAMESPACE='behind-home-plate:professional-world-result:save:0.4:';
function storageKey(scope){A.validateScope(scope);return NAMESPACE+encodeURIComponent(JSON.stringify([scope.worldId,scope.careerId,scope.saveSlotId]));}
function encode(state,context){W.validate(state,context);const body={format:FORMAT,scope:copy(context.expectedScope),sourceBinding:copy(context.sourceBinding),state:copy(state)};return JSON.stringify({...body,integrity:{algorithm:'SHA-256',checksum:hash(body)}});}
function admit(json,context){check(typeof json==='string','RESULT_SAVE_JSON_REQUIRED');let e;try{e=JSON.parse(json);}catch{throw Error('MALFORMED_RESULT_SAVE_JSON');}
 J.validate(e);shape(e,['format','scope','sourceBinding','state','integrity'],'INVALID_RESULT_SAVE_ENVELOPE');
 check(e.format===FORMAT,'UNSUPPORTED_RESULT_SAVE_FORMAT');check(equal(e.scope,context.expectedScope),'RESULT_SAVE_SCOPE_MISMATCH');check(equal(e.sourceBinding,context.sourceBinding),'SOURCE_BINDING_MISMATCH');
 shape(e.integrity,['algorithm','checksum'],'INVALID_RESULT_SAVE_INTEGRITY');const {integrity,...body}=e;
 check(integrity.algorithm==='SHA-256'&&/^[0-9a-f]{64}$/.test(integrity.checksum)&&hash(body)===integrity.checksum,'RESULT_SAVE_CHECKSUM_MISMATCH');
 W.validate(e.state,context);return freeze(copy(e.state));
}
function createHost({expectedScope,sourceBinding,allocateId,storage,testOnlyFault=null}={}){
 A.validateScope(expectedScope);A.validateBinding(sourceBinding);
 const context=freeze({expectedScope:copy(expectedScope),sourceBinding:copy(sourceBinding)}),key=storageKey(expectedScope);
 let owner=null,epoch=0,busy=false;
 const current=()=>{check(owner!==null,'RESULT_WORLD_NOT_INITIALIZED');return owner;};
 const fault=stage=>{if(testOnlyFault)testOnlyFault(freeze({classification:'TEST_ONLY_ABORT_NO_CANDIDATE_ACCESS',stage}));};
 const install=state=>{W.validate(state,context);owner=freeze(state);epoch++;};
 function mutate(fn){check(!busy,'REENTRANT_RESULT_WORLD_COMMAND');busy=true;try{return fn();}finally{busy=false;}}
 function foundationOpen(){check(current().world.calendar.clock.sequence===owner.world.resultAuthority.baseSequence,'RESULT_FOUNDATION_PHASE_CLOSED');}
 function newGame(setup,{creationSourceRef}={}){return mutate(()=>{check(owner===null,'RESULT_WORLD_ALREADY_INITIALIZED');const b=A.createWorld({scope:expectedScope,sourceBinding,setup,creationSourceRef,allocateId});install({world:W.initialize(b),preparation:null});return inspect();});}
 function dispatchWorld(request){return mutate(()=>{foundationOpen();const result=A.execute(W.foundation(owner.world),copy(request),{allocateId});if(result.created)install({world:W.initialize(result.world),preparation:owner.preparation});return freeze({created:result.created,eventId:result.eventId});});}
 function prepare(request){return mutate(()=>{foundationOpen();check(owner.preparation===null,'PREPARATION_ALREADY_EXISTS');const p=R.createPreparation(W.foundation(owner.world),{...copy(request),allocateId});install({world:owner.world,preparation:p});return copy(p);});}
 function refreshCapabilities(request){return mutate(()=>{foundationOpen();const p=R.refreshCapabilities(W.foundation(owner.world),owner.preparation,{...copy(request),allocateId});install({world:owner.world,preparation:p});return copy(p);});}
 function inspect(){return owner===null?null:freeze(copy(owner));}
 function settle(request,candidate){return mutate(()=>{const result=W.settle(current(),request,candidate,{fault});if(result.created)install(result.state);
  // This is a response-loss boundary, after the atomic World commit.
  fault('after-install-before-return');return freeze({created:result.created,lookupOnly:result.lookupOnly===true,receipt:copy(result.receipt)});});}
 function commitLifecycle(request){return mutate(()=>{const result=W.start(current(),request);if(result.created)install(result.state);return freeze({created:result.created,eventId:result.eventId});});}
 function start(request){check(request?.type==='start-professional-match','SOURCE_ADMISSION_REQUIRES_RUNTIME_FACTORY');return commitLifecycle(request);}
 function findReceipt({scope,seasonId,scheduleEntryId,matchId,sourceDigest,gameRecordDigest,resultDigest,completionDigest}){
  A.assertScope(current().world,scope);check(seasonId===owner.world.season.seasonId,'RECEIPT_SEASON_MISMATCH');
  const ledger=owner.world.settlementLedger.find(l=>l.receipt.matchId===matchId&&l.receipt.scheduleEntryId===scheduleEntryId);if(!ledger)return null;
  for(const [k,v]of Object.entries({sourceDigest,gameRecordDigest,resultDigest,completionDigest}))check(ledger.receipt[k]===v,'RECEIPT_RESULT_MISMATCH');return freeze(copy(ledger.receipt));
 }
 const runtimeOwner=Object.freeze({inspect:()=>W.readFoundation(current())});
 let nativeFactory=null,session=null,sessionKey=null;
 function createRuntime({request,compiled,seed}={}){
  current();const input=compiled||W.compile(owner,request),key=P.hash({request,compiled:input,seed});
  if(session){check(key===sessionKey,'RESULT_RUNTIME_INITIALIZATION_CONFLICT');return session;}
  check(!owner.world.results.some(r=>r.scheduleEntryId===request.scheduleEntryId),'RESULT_RUNTIME_ALREADY_SETTLED_NO_RESTART');
  check(!owner.world.resultAuthority.sourcePins.some(p=>p.scheduleEntryId===request.scheduleEntryId),'RUNTIME_PERSISTENCE_NOT_VERIFIED');
  nativeFactory??=require('./factory.cjs').createFactory({owner:runtimeOwner});
  const raw=nativeFactory.create({request,compiled:input,seed}),q=freeze(copy(request));let observedReceipt=null;
  const opening=raw.inspect(),source=opening.professionalSource,w=current().world,entry=w.schedule.find(e=>e.matchId===source.matchId);
  commitLifecycle({commandId:'admit-source:'+source.digest,type:'admit-professional-match-source',scope:copy(w.scope),seasonId:w.season.seasonId,scheduleEntryId:source.scheduleEntryId,matchId:source.matchId,expectedWorldRevision:w.calendar.clock.sequence,expectedScheduleRevision:entry.revision,sourceDigest:source.digest,hostRequest:copy(q),initializationPolicy:copy(source.initializationPolicy)});
  const candidate=()=>W.candidateFromMatch(raw.inspect(),q);
  function settlementCommand(commandId){return W.command(current(),candidate(),commandId);}
  function acknowledge(receipt){const c=candidate(),lookup=W.command(current(),c,receipt.commandId),known=findReceipt(lookup);check(known&&equal(known,receipt),'UNVERIFIABLE_WORLD_RECEIPT');observedReceipt=known;return copy(known);}
  function submitResult(command){const result=settle(command,candidate());acknowledge(result.receipt);return result;}
  function recoverReceipt(){const lookup=W.command(current(),candidate(),'receipt-lookup'),known=findReceipt(lookup);if(known)acknowledge(known);return known;}
  function markInProgress(commandId){const m=raw.inspect(),w=current().world,entry=w.schedule.find(e=>e.matchId===m.id);
   return start({commandId,type:'start-professional-match',scope:copy(w.scope),seasonId:w.season.seasonId,scheduleEntryId:entry.scheduleEntryId,matchId:m.id,expectedWorldRevision:w.calendar.clock.sequence,expectedScheduleRevision:entry.revision,sourceDigest:m.professionalSource.digest,hostRequest:copy(q),initializationPolicy:copy(m.professionalSource.initializationPolicy)});
  }
  session=Object.freeze({...raw,resultCandidate:candidate,settlementCommand,submitResult,acknowledgeSettlement:acknowledge,recoverReceipt,markInProgress,
   settlementStatus:()=>freeze({completed:raw.inspect().completed,settled:observedReceipt!==null,receipt:observedReceipt?copy(observedReceipt):null,runtimePersistence:'RUNTIME_PERSISTENCE_NOT_VERIFIED'})});
  sessionKey=key;return session;
 }
 async function exportJSON(){return encode(current(),context);}
 async function restoreJSON(json){check(!busy,'REENTRANT_RESULT_WORLD_COMMAND');const started=epoch,candidate=admit(json,context);await Promise.resolve();
  check(started===epoch&&!busy,'RESULT_OWNER_CHANGED_DURING_RESTORE');check(session===null,'LIVE_RUNTIME_RESTORE_NOT_SUPPORTED');
  if(owner&&equal(owner,candidate))return freeze({status:'unchanged'});install(candidate);return freeze({status:'restored'});
 }
 async function saveToStorage(){check(typeof storage?.setItem==='function','RESULT_STORAGE_ADAPTER_REQUIRED');const started=epoch,json=await exportJSON();check(started===epoch,'RESULT_OWNER_CHANGED_DURING_SAVE');storage.setItem(key,json);return {storageKey:key,characters:json.length};}
 async function loadFromStorage(){check(typeof storage?.getItem==='function','RESULT_STORAGE_ADAPTER_REQUIRED');return restoreJSON(storage.getItem(key));}
 return Object.freeze({newGame,dispatchWorld,prepare,refreshCapabilities,inspect,scope:()=>freeze(copy(expectedScope)),createRuntime,settle,start,findReceipt,exportJSON,restoreJSON,saveToStorage,loadFromStorage,storageKey:()=>key});
}
module.exports=Object.freeze({FORMAT,NAMESPACE,storageKey,encode,admit,createHost});
