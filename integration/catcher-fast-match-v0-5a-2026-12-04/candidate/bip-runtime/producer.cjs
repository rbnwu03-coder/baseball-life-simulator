'use strict';
// Observe the original samplers' returned values. No sampler or pitch formula is
// replaced, no roll/outcome option is accepted, and no Player/script entry is loaded.
const vm=require('node:vm'),Integrity=require('../runtime/baseline/baseline/upstream/baseline/shared/source-integrity.cjs');
const {P,J}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult;
const {check}=P;
const A=require('./authority.cjs'),fs=require('node:fs'),path=require('node:path');
const FILES=['pitcher-mental-state.js','pitcher-process-state.js','pitch-sequencing.js','pitcher-catcher-tactical-integration.js','batted-ball-physical.js','batted-ball-outcome-mapping.js','pitch-pa-lifecycle.js','offensive-plate-approach.js'];
function createProducer({onObservation=null,authorizeIntent=null}={}){let ticket=null,calls=0;const instrumented=[];let groundVerificationDerivation=null;
 const observe=(owner,input,sample)=>{check(ticket,'DETAILED_NATIVE_RNG_TICKET_REQUIRED');check(Number.isFinite(sample)&&sample>=0&&sample<1,'DETAILED_NATIVE_SAMPLE_INVALID');if(ticket.mode==='verification'){const index=ticket.verifiedDraws,saved=ticket.expectedDraws[index];check(saved&&J.equal(saved,{cursor:ticket.cursor+index,owner,input,sample}),'GROUND_VERIFY_NATIVE_TRANSCRIPT_ORDER_OR_SAMPLE');ticket.verifiedDraws++;return saved.sample;}ticket.draws.push({cursor:ticket.cursor++,owner,input,sample});if(onObservation)onObservation();return sample;};
 const context=vm.createContext({__observe:observe,__groundVerificationActive:()=>ticket?.mode==='verification',
 __validatedTargetZoneRequest:(paId,pitchNumber)=>{check(ticket&&ticket.admission.paId===paId&&ticket.admission.pitchWindowId===paId+'|pitch-'+pitchNumber,'TARGET_REQUEST_NATIVE_WINDOW_MISMATCH');const r=ticket.admission.targetRequest;if(r)ticket.targetTrace.push({stage:'TACTICAL_TARGET_REQUEST',value:J.copy(r)});return r===null?null:J.copy(r);},
 __noteTargetAccepted:value=>{check(ticket?.targetTrace.length===1,'TARGET_ACCEPTANCE_ORDER_INVALID');ticket.targetTrace.push({stage:'TACTICAL_TARGET_ACCEPTANCE',value:J.copy(value)});},
 __noteTargetRealized:value=>{check(ticket?.targetTrace.length===2,'TARGET_REALIZATION_ORDER_INVALID');ticket.targetTrace.push({stage:'NATIVE_TARGET_REALIZATION',value:J.copy(value)});},
 __validatedPitchTypeRequest:(paId,pitchNumber)=>{check(ticket&&ticket.admission.paId===paId&&ticket.admission.pitchWindowId===paId+'|pitch-'+pitchNumber,'TYPE_REQUEST_NATIVE_WINDOW_MISMATCH');const r=ticket.admission.typeRequest;if(r)ticket.typeTrace.push({stage:'TACTICAL_REQUEST',value:J.copy(r)});return r===null?null:J.copy(r);},
 __noteTypeAccepted:value=>{check(ticket?.typeTrace.length===1,'TYPE_ACCEPTANCE_ORDER_INVALID');ticket.typeTrace.push({stage:'TACTICAL_ACCEPTANCE',value:J.copy(value)});},
 __noteTypePhysical:value=>{check(ticket?.typeTrace.length===2,'TYPE_PHYSICAL_PRODUCTION_ORDER_INVALID');ticket.typeTrace.push({stage:'NATIVE_PHYSICAL_PRODUCTION',value:J.copy(value)});},__validatedIntent:(paId,pitchNumber)=>{check(ticket&&ticket.admission.paId===paId&&ticket.admission.pitchWindowId===paId+'|pitch-'+pitchNumber,'NATIVE_CATCHER_ADMISSION_TICKET_REQUIRED');return ticket.admission.intent===null?undefined:ticket.admission.intent;},__noteTacticalInput:input=>{check(ticket&&input.paIdentity===ticket.admission.paId&&input.pitchIdentity===ticket.admission.pitchWindowId&&(input.intentOverride??null)===ticket.admission.intent,'NATIVE_CATCHER_INTENT_INPUT_MISMATCH');check(ticket.consumer===null,'DUPLICATE_NATIVE_TACTICAL_CONSUMPTION');ticket.consumer={owner:'PitcherCatcherTacticalIntegration.createTacticalPitchDecision',paId:input.paIdentity,pitchWindowId:input.pitchIdentity,receivedIntent:input.intentOverride??null,authorityDigest:ticket.admission.authorityDigest,sourceDigest:ticket.admission.sourceDigest,commandId:ticket.admission.commandId,payloadDigest:ticket.admission.payloadDigest};}});vm.runInContext('Math.random=()=>{throw Error("DETAILED_MATH_RANDOM_FORBIDDEN")};Object.defineProperty(globalThis,"player",{get(){throw Error("DETAILED_PLAYER_READ_FORBIDDEN")}})',context);
 for(const file of FILES){const raw=['offensive-plate-approach.js','pitcher-catcher-tactical-integration.js'].includes(file)?require('./integrity.cjs').readVerified('bip-runtime/native/'+file).toString('utf8'):Integrity.readVerified('engine/'+file).toString('utf8');let text=raw;
  if(file==='offensive-plate-approach.js'){const derived=require('./verify-ground-pitch.cjs').augmentNativeSource(raw);text=derived.source;groundVerificationDerivation=derived.evidence;instrumented.push({file,changes:'validation-only original primitive projection; resolveNextPitch/simulatePlateAppearance forbidden under verification ticket',evidence:derived.evidence});const anchor='        pitcherRuntime: state.pitcherRuntime,';check(text.split(anchor).length===2,'OPA_TACTICAL_INTENT_ADAPTER_ANCHOR_DRIFT');text=text.replace(anchor,anchor+'\n        intentOverride: __validatedIntent(state.paIdentity, pitchNumber),');instrumented.push({file,changes:'forward only the already-admitted intent into original Tactical input.intentOverride'});}
  if(file==='pitcher-catcher-tactical-integration.js'){const anchor='function createTacticalPitchDecision(input = {}) {';check(text.split(anchor).length===2,'TACTICAL_CONSUMER_OBSERVER_ANCHOR_DRIFT');text=text.replace(anchor,anchor+'\n    __noteTacticalInput(input);');instrumented.push({file,changes:'observe actual original Tactical entry input; no selection/weight/realization changes'});}
  const re=/return stableHash\(`\$\{(RNG_NAMESPACE|PITCH_SEED_NAMESPACE|namespace)\}\|\$\{identity\}\|\$\{label\}`\) \/ 4294967296;/g;
  let count=0;text=text.replace(re,(line,namespace)=>{count++;return 'return __observe('+JSON.stringify(file)+',`${'+namespace+'}|${identity}|${label}`,('+line.slice(7,-1)+'));';});
  if(['pitch-sequencing.js','pitcher-catcher-tactical-integration.js','offensive-plate-approach.js','batted-ball-physical.js'].includes(file))check(count===1,'NATIVE_SAMPLER_INSTRUMENTATION_ANCHOR_DRIFT');
  if(file==='pitch-pa-lifecycle.js'){const from='const unit=(...x)=>parseInt(hash(x),16)/4294967296;';check(text.includes(from),'NATIVE_FOUL_SAMPLER_ANCHOR_DRIFT');text=text.replace(from,'const unit=(...x)=>__observe("pitch-pa-lifecycle.js",JSON.stringify(x),parseInt(hash(x),16)/4294967296);');count++;}
  if(count)instrumented.push({file,observations:count,changes:'return-value observation only; original hash expression retained'});
  vm.runInContext(text,context,{filename:file});
 }
 const O=context.OffensivePlateApproach,T=context.PitcherCatcherTacticalIntegration;
 function execute(state,abilities,rng,command){check(!ticket,'REENTRANT_DETAILED_NATIVE_PRODUCER');check(typeof authorizeIntent==='function','TRUSTED_CATCHER_COMMAND_ISSUER_REQUIRED');const admission=authorizeIntent(command);ticket={cursor:rng.cursor,draws:[],admission,consumer:null,typeTrace:[],targetTrace:[]};calls++;
  try{const result=O.resolveNextPitch(J.copy(state),J.copy(abilities),{physicalOutcomeResolver:({physicalTruth:t})=>t.ballType==='flyBall'&&t.depth==='medium'&&t.direction==='middle'?{result:'flyBallCatchPending',authority:'originalPhysicalOutcomeResolverToProfessionalDefense',contactQuality:t.executionEvidence.continuousContactScore,resolvedContact:null}:null});check(ticket.consumer,'NATIVE_TACTICAL_CONSUMER_NOT_EXECUTED');return J.copy({result,rng:{seed:rng.seed,cursor:ticket.cursor},draws:ticket.draws,nativeConsumer:ticket.consumer,nativeTypeConsumer:admission.typeRequest?{version:'native-pitch-type-consumer/0.1',trace:ticket.typeTrace}:null,nativeTargetConsumer:admission.targetRequest?{version:'native-target-zone-consumer/0.1',trace:ticket.targetTrace}:null});}finally{ticket=null;}}
 // Structural transcript checks and ground source primitives validate saved
 // production. Verification never invokes the PA resolver or allocates draws.
 function validateDraws(draws,before,after){check(before.seed===after.seed&&after.cursor===before.cursor+draws.length,'DETAILED_RNG_CURSOR_MISMATCH');
  for(const [i,d]of draws.entries()){P.shape(d,['cursor','owner','input','sample'],'DETAILED_RNG_DRAW_SHAPE');check(FILES.includes(d.owner)&&d.cursor===before.cursor+i&&typeof d.input==='string'&&O.stableHash(d.input)/4294967296===d.sample,'DETAILED_RNG_TRANSCRIPT_MISMATCH');}return true;}
 function validateTypeConsumption(q,s,event,witness){
  const request=A.typeRequest(s,q);
  if(!request){check(witness===null&&!event.pitch.pitchTacticalState.pitcherResponse.typeAcceptance,'UNREQUESTED_TYPE_CONSUMER_FORBIDDEN');return true;}
  const accepted=T.acceptRequestedPitchType({pitchTypeRequest:request,paIdentity:q.expectedPitchWindow.paId,pitchIdentity:q.expectedPitchWindow.pitchWindowId,context:{gameId:s.baseSource.matchId,pitcherId:s.repertoireAdmission.context.pitcher.actorId}});
  const physical={version:'native-accepted-type-production/0.1',acceptedPitchType:accepted.acceptedPitchType,pitchType:event.pitch.pitchType,velocity:event.pitch.velocity,movement:event.pitch.movement};
  check(event.pitch.pitchType===accepted.acceptedPitchType&&J.equal(event.pitch.pitchTacticalState.pitcherResponse.typeAcceptance,accepted),'NATIVE_TYPE_ACCEPTANCE_NOT_CONSUMED');
  check(J.equal(witness,{version:'native-pitch-type-consumer/0.1',trace:[{stage:'TACTICAL_REQUEST',value:request},{stage:'TACTICAL_ACCEPTANCE',value:accepted},{stage:'NATIVE_PHYSICAL_PRODUCTION',value:physical}]}),'NATIVE_TYPE_CONSUMER_WITNESS_MISMATCH');return true;
 }
 function validateTargetConsumption(q,s,event,witness){
  const request=A.targetRequest(s,q),response=event.pitch.pitchTacticalState.pitcherResponse;
  if(!request){check(witness===null&&!response.targetAcceptance,'UNREQUESTED_TARGET_CONSUMER_FORBIDDEN');return true;}
  const accepted=T.acceptRequestedTargetZone({targetZoneRequest:request,paIdentity:q.expectedPitchWindow.paId,pitchIdentity:q.expectedPitchWindow.pitchWindowId,context:{gameId:s.baseSource.matchId,pitcherId:s.targetContract.participants.pitcher.actorId,bats:'R'}},response.acceptedPitchClass);
  const resolved=O.resolvePitchLocation({targetIntent:accepted.targetIntent,intendedPitchClass:accepted.acceptedPitchClass,controlRealization:event.pitch.controlRealization,bats:'R',legacyLocation:event.pitch.location});
  const {location,targetIntent,...execution}=resolved;
  check(resolved.targetSource!=='legacyLocationFallback'&&J.equal(response.targetAcceptance,accepted)&&J.equal(event.pitch.targetIntent,targetIntent)&&event.pitch.location===location&&J.equal(event.pitch.locationRealization,execution),'NATIVE_TARGET_ACCEPTANCE_NOT_CONSUMED');
  const realized={version:'native-accepted-target-realization/0.1',targetIntent:J.copy(accepted.targetIntent),resolved:J.copy(resolved)};
  check(J.equal(witness,{version:'native-target-zone-consumer/0.1',trace:[{stage:'TACTICAL_TARGET_REQUEST',value:request},{stage:'TACTICAL_TARGET_ACCEPTANCE',value:accepted},{stage:'NATIVE_TARGET_REALIZATION',value:realized}]}),'NATIVE_TARGET_CONSUMER_WITNESS_MISMATCH');return true;
 }
 function verifyGroundProduction(m,p){
  check(!ticket,'REENTRANT_DETAILED_NATIVE_PRODUCER');check(typeof authorizeIntent==='function','TRUSTED_CATCHER_COMMAND_ISSUER_REQUIRED');
  const C=require('./contract.cjs'),s=C.validateSource(m.professionalSource),q=p.request;C.checkCommand(q,s);const admission=authorizeIntent(q);
  check(p.nativePitchEvent?.pitchResult==='ballInPlay'&&p.nativePitchEvent.battedBallPhysicalTruth?.ballType==='groundBall','GROUND_VERIFY_FAIR_GROUND_REQUIRED');
  validateDraws(p.draws,m.rng,p.rngAfter);const abilities=P.cap(s.baseSource,m.pitchWindow.participants.batter.actorId).plateApproach;
  ticket={mode:'verification',cursor:m.rng.cursor,expectedDraws:J.copy(p.draws),verifiedDraws:0,admission,consumer:null,typeTrace:[],targetTrace:[]};
  try{
   const result=context.__verifyGroundPitchPrimitives(J.copy(m.offensivePlateAppearanceState),J.copy(abilities));
   check(ticket.verifiedDraws===ticket.expectedDraws.length&&ticket.consumer,'GROUND_VERIFY_TRANSCRIPT_NOT_FULLY_CONSUMED');
   const production={result,rng:J.copy(p.rngAfter),draws:J.copy(p.draws),nativeConsumer:J.copy(ticket.consumer),nativeTypeConsumer:admission.typeRequest?{version:'native-pitch-type-consumer/0.1',trace:J.copy(ticket.typeTrace)}:null,nativeTargetConsumer:admission.targetRequest?{version:'native-target-zone-consumer/0.1',trace:J.copy(ticket.targetTrace)}:null};
   check(J.equal(p,C.pitchEvent(m,q,production)),'GROUND_VERIFY_NATIVE_PITCH_OR_PHYSICAL_MISMATCH');return true;
  }finally{ticket=null;}
 }
 function verifySingleProduction(m,p){
  check(!ticket,'REENTRANT_DETAILED_NATIVE_PRODUCER');check(typeof authorizeIntent==='function','TRUSTED_CATCHER_COMMAND_ISSUER_REQUIRED');
  const C=require('./contract.cjs'),s=C.validateSource(m.professionalSource),q=p.request;C.checkCommand(q,s);const admission=authorizeIntent(q);
  check(p.nativePitchEvent?.pitchResult==='ballInPlay'&&p.nativeStateAfter.completed&&p.nativeStateAfter.result==='single'&&p.nativeStateAfter.officialBallInPlayOutcome?.defenseConsumed===false,'GROUND_VERIFY_FAIR_GROUND_REQUIRED');
  validateDraws(p.draws,m.rng,p.rngAfter);const abilities=P.cap(s.baseSource,m.pitchWindow.participants.batter.actorId).plateApproach;
  ticket={mode:'verification',cursor:m.rng.cursor,expectedDraws:J.copy(p.draws),verifiedDraws:0,admission,consumer:null,typeTrace:[],targetTrace:[]};
  try{
   const result=context.__verifySinglePitchPrimitives(J.copy(m.offensivePlateAppearanceState),J.copy(abilities));
   check(ticket.verifiedDraws===ticket.expectedDraws.length&&ticket.consumer,'GROUND_VERIFY_TRANSCRIPT_NOT_FULLY_CONSUMED');
   const production={result,rng:J.copy(p.rngAfter),draws:J.copy(p.draws),nativeConsumer:J.copy(ticket.consumer),nativeTypeConsumer:admission.typeRequest?{version:'native-pitch-type-consumer/0.1',trace:J.copy(ticket.typeTrace)}:null,nativeTargetConsumer:admission.targetRequest?{version:'native-target-zone-consumer/0.1',trace:J.copy(ticket.targetTrace)}:null};
   check(J.equal(p,C.pitchEvent(m,q,production)),'GROUND_VERIFY_NATIVE_PITCH_OR_PHYSICAL_MISMATCH');return true;
  }finally{ticket=null;}
 }
 return Object.freeze({execute,verifySingleProduction,verifyGroundProduction,validateDraws,validateTypeConsumption,validateTargetConsumption,OPA:O,Tactical:T,telemetry:()=>({nativePitchCalls:calls}),groundVerificationDerivation:J.freeze(groundVerificationDerivation),instrumented:J.freeze(instrumented)});
}
module.exports=Object.freeze({createProducer,FILES});
