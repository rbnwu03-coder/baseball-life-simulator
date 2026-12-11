'use strict';
const {initialize}=require('./fixture/prepare-zone.cjs'),Runtime=require('./zone-runtime/index.cjs'),Base=require('./runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs'),{P,J}=Base.WorldResult,{SLOT,createStore}=require('./store.cjs');
const {check,shape,hash}=P,{copy,freeze}=J;
const {projectObservation}=require('./zone-observation.cjs');
async function createPCSession({dataDir}={}){let current=await initialize(),staged=null,busy=false,revision=0;const store=createStore(dataDir),requests=new Map(),observations=new Map();
 function rememberObservation(){
  const observation=projectObservation(current.inspect()),prior=observations.get(observation.window.id);
  check(!prior||J.equal(prior,observation),'OBSERVATION_WINDOW_CONTENT_CONFLICT');
  if(!prior)observations.set(observation.window.id,observation);
  return prior||observation;
 }
 const api=Runtime.createHostAPI({host:current,createRestoredHost:context=>{staged=Runtime.createHost({...context,allocateId(){throw Error('PC_RESTORE_ACTOR_ALLOCATION_FORBIDDEN');}});return staged;},store});
 function publicState(){const state=current.inspect(),m=state.detailedMatch,s=m.professionalSource.baseSource,view=api.getView(),decision=api.getCatcherDecisionWindow();
  const publicPerson=actor=>{const b=P.binding(s,actor),p=state.world.persons.find(x=>x.personId===b.personId);check(p,'PC_PUBLIC_PERSON_SOURCE_REQUIRED');return {actorId:actor,personId:b.personId,name:p.name};};
  const roles=P.lifecycle.assignment(s,P.lifecycle.frame(m)),actors={pitcher:publicPerson(roles.pitcher),catcher:publicPerson(roles.catcher),batter:publicPerson(m.offensivePlateAppearanceState.batterId)},bat=m.gameRecord.playerLines[actors.batter.personId].batting,pit=m.gameRecord.playerLines[actors.pitcher.personId].pitching;
  const safeDecision=decision.status==='PA_COMPLETED'?copy(decision):{version:'pc-catcher-decision/0.1',status:'OPEN',paId:decision.paId,pitchWindowId:decision.pitchWindowId,eventSequence:decision.eventSequence,count:copy(decision.count),viewToken:decision.windowToken,allowedIntents:copy(decision.allowedIntents)};
  return freeze({version:'pc-catcher-browser-view/0.1',revision,targetOptions:copy(current.getTargetOptions()),repertoire:copy(current.getRepertoire()),observationWindow:copy(rememberObservation().window),view:copy(view),decision:safeDecision,overview:{runners:m.runners.map(Boolean),actors,clubs:{home:state.world.clubs.find(x=>x.clubId===s.homeClubId).name,away:state.world.clubs.find(x=>x.clubId===s.awayClubId).name},statistics:{batter:{PA:bat.PA,BB:bat.BB,AB:bat.AB},pitcher:{BF:pit.BF,BB:pit.BB}},paResult:m.offensivePlateAppearanceState.resultApplied?m.offensivePlateAppearanceState.result:null,matchCompleted:m.completed,worldResultCount:state.world.results.length},events:api.getNewEvents({afterSequence:-1})});
 }
 async function invoke(method,input){J.validate(input);if(method==='getView'||method==='getCatcherDecisionWindow'){shape(input,[],'INVALID_PC_READ_REQUEST');const state=publicState();return {...state,saveAvailable:await store.available()};}
  if(method==='getTargetOptions'){shape(input,[],'INVALID_TARGET_OPTIONS_READ_REQUEST');return current.getTargetOptions();}
  if(method==='getRepertoire'){shape(input,[],'INVALID_REPERTOIRE_READ_REQUEST');return current.getRepertoire();}
  if(method==='getNewEvents'){shape(input,['afterSequence'],'INVALID_PC_EVENT_REQUEST');return api.getNewEvents(input);}
  if(method==='getObservation'){
   shape(input,['windowId'],'INVALID_OBSERVATION_READ_REQUEST');
   check(typeof input.windowId==='string'&&/^observation:[a-f0-9]{64}$/.test(input.windowId),'INVALID_OBSERVATION_WINDOW_ID');
   const observation=observations.get(input.windowId);
   check(observation,'UNKNOWN_OBSERVATION_WINDOW');
   return observation;
  }
  check(!busy,'PC_HOST_OPERATION_IN_PROGRESS');busy=true;
  try{if(method==='submitCatcherIntent'){shape(input,['requestId','viewToken','catcherIntent',...(Object.hasOwn(input,'requestedPitchType')?['requestedPitchType']:[]),...(Object.hasOwn(input,'requestedTargetZone')?['requestedTargetZone']:[])],'INVALID_PC_BROWSER_COMMAND');check(!Object.hasOwn(input,'requestedPitchType')||input.requestedPitchType===null||current.getRepertoire().availablePitchTypes.includes(input.requestedPitchType),'UNAUTHORIZED_REQUESTED_PITCH_TYPE');check(!Object.hasOwn(input,'requestedTargetZone')||input.requestedTargetZone===null||current.getTargetOptions().availableZones.some(z=>z.enabled&&z.id===input.requestedTargetZone),'UNSUPPORTED_REQUESTED_TARGET_ZONE');check(typeof input.requestId==='string'&&/^[a-zA-Z0-9:_-]{8,100}$/.test(input.requestId),'INVALID_REQUEST_ID');check(typeof input.viewToken==='string'&&/^[a-f0-9]{64}$/.test(input.viewToken),'INVALID_VIEW_TOKEN');check(['challenge','expand'].includes(input.catcherIntent),'UNSUPPORTED_CATCHER_INTENT');const digest=hash(input),commandId='browser:'+input.requestId,previous=requests.get(input.requestId),prior=current.inspect().detailedReceipts[commandId];if(previous)check(previous.digest===digest,'PC_REQUEST_ID_PAYLOAD_CONFLICT');if(previous?.committed&&!prior)throw Error('REQUEST_FROM_PREVIOUS_LOAD');requests.set(input.requestId,{digest,committed:previous?.committed||false});
    const response=api.submitCatcherIntent({commandId,windowToken:input.viewToken,catcherIntent:input.catcherIntent,requestedPitchType:input.requestedPitchType??null,requestedTargetZone:input.requestedTargetZone??null});requests.set(input.requestId,{digest,committed:true});if(!prior)revision++;return {requestId:input.requestId,replayed:!!prior,receipt:response.receipt,...publicState(),saveAvailable:await store.available()};}
   if(method==='save'){shape(input,[],'FIXED_SLOT_REQUEST_REQUIRED');const result=await api.save({saveId:SLOT});return {status:result.status,...publicState(),saveAvailable:true};}
   if(method==='load'){shape(input,[],'FIXED_SLOT_REQUEST_REQUIRED');try{await api.load({saveId:SLOT});current=staged;staged=null;revision++;observations.clear();}catch(e){staged=null;throw e;}return {status:'loaded',...publicState(),saveAvailable:true};}
   throw Error('PC_METHOD_NOT_ALLOWED');
  }finally{busy=false;}}
 return Object.freeze({invoke,inspectPrivate:()=>current.inspect(),telemetry:()=>current.telemetry(),exportPrivate:()=>current.exportJSON(),publicState});
}
module.exports={createPCSession};
