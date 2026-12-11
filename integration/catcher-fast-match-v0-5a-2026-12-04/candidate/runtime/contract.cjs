'use strict';
const Base=require('./baseline/baseline/upstream/baseline/portable-runtime.cjs'),I=require('./integrity.cjs');
const {P,J}=Base.WorldResult,{check,shape,hash}=P,{copy,equal,freeze}=J;
const A=require('./authority.cjs');
const Terminal=require('./terminal.cjs');
const Native=require('./baseline/baseline/upstream/baseline/engine/native-match-state.js'),S=require('./baseline/baseline/upstream/psychological-source.cjs');
// Original receipt integrity validation is separate from the instrumented
// production VM. Foul source/hash validation must never allocate Match RNG draws.
const assertNativeResult=require('./baseline/baseline/upstream/baseline/engine/offensive-plate-approach.js').assertPitchResultIntegrity;
const PROFILE='professional-detailed-pa-initialization/0.3',SOURCE='professional-detailed-pa-source/0.3',EVENT='professional-detailed-pitch-event/0.3';
const SNAPSHOT='professional-detailed-pa-snapshot/0.3',FORMAT='professional-terminal-pa-session-save/0.1';
function validateSource(s){shape(s,['version','profile','baseSource','psychologicalSource','mentalInitialization','genesisDigest','ledgerDigest','implementationDigest','eligibility','catcherAuthority','nativeEntryContext','digest'],'INVALID_DETAILED_SOURCE');
 const {digest,...body}=s;check(s.version===SOURCE&&s.profile===PROFILE&&digest===hash(body)&&s.implementationDigest===I.digest(),'DETAILED_SOURCE_PROFILE_OR_PIN_MISMATCH');
 P.validateSource(s.baseSource);S.validateInputs(s.psychologicalSource);
 const p=s.psychologicalSource,m=s.mentalInitialization;check(m.baseSourceDigest===s.baseSource.digest&&m.matchId===s.baseSource.matchId&&m.psychologicalSourceDigest===p.digest&&equal(m.pitcherBinding,p.binding),'DETAILED_MENTAL_SOURCE_PAIR_MISMATCH');
 check(equal(m.nativePitcherRuntime.mentalState,p.initialMentalState)&&equal(m.nativePitcherRuntime.responseProfile,p.responseProfile)&&equal(s.eligibility,p.eligibility)&&s.eligibility.productionEligible===false,'DETAILED_MENTAL_OR_ELIGIBILITY_MISMATCH');
 A.validate(s);return s;}
function makeSource(view,origin){const n=view.nativeMatch,m=view.psychological.initialization,ledger=view.psychological.ledger;
 check(n&&m&&n.simulationCursor===0&&n.simulationLog.length===1&&n.simulationLog[0].type==='matchEntry'&&!n.completed&&!n.offensivePlateAppearanceState&&!n.pitcherRuntimeState,'DETAILED_REQUIRES_UNPLAYED_FACTORY_ENTRY');
 const psychologicalSource=ledger.sources.find(s=>s.digest===m.psychologicalSourceDigest);check(psychologicalSource,'DETAILED_ADMITTED_PSYCHOLOGICAL_SOURCE_REQUIRED');
 const body={version:SOURCE,profile:PROFILE,baseSource:copy(n.professionalSource),psychologicalSource:copy(psychologicalSource),mentalInitialization:copy(m),genesisDigest:view.psychological.genesis.digest,ledgerDigest:hash(ledger),implementationDigest:I.digest(),eligibility:copy(psychologicalSource.eligibility)};
 body.nativeEntryContext=copy(n.matchContext);body.catcherAuthority=A.make(body,origin);return freeze(validateSource({...body,digest:hash(body)}));}
function participants(s,f){return Object.fromEntries(Object.entries(P.lifecycle.assignment(s.baseSource,f)).map(([role,actor])=>[role,copy(P.binding(s.baseSource,actor))]));}
function count(pa){return {balls:pa.balls,strikes:pa.strikes};}
function window(m){const pa=m.offensivePlateAppearanceState;return {paId:pa.paIdentity,pitchWindowId:pa.paIdentity+'|pitch-'+(pa.pitchNumber+1),pitchNumber:pa.pitchNumber+1,participants:participants(m.professionalSource,P.lifecycle.frame(m))};}
function initialMatch(s,OPA){validateSource(s);const b=s.baseSource,rosters=P.rosters(b);
 // Construct a NEW Match using original opening/frame owners. No old compressed
 // Match is patched, and no compressed PA has run or is imported as pitch history.
 const m={id:b.matchId,profile:PROFILE,professionalSource:copy(s),...Native.opening(),...Native.frame(b.initializationPolicy.seed,rosters,9),...Native.completion(),pitcherRuntimeState:copy(s.mentalInitialization.nativePitcherRuntime)};
 P.lifecycle.validateFrame(b,P.lifecycle.frame(m));const roles=P.lifecycle.assignment(b,P.lifecycle.frame(m)),cap=P.cap(b,roles.batter),receiver=P.cap(b,roles.catcher);
 check(roles.pitcher===s.psychologicalSource.binding.actorId&&['R','L','S'].includes(cap.plateApproach.bats),'DETAILED_ACTIVE_ACTOR_SOURCE_REQUIRED');
 const paId=OPA.createPlateAppearanceIdentity({matchId:m.id,paId:'detailed-pa-1|seed-'+m.simulationSeed,batterId:roles.batter,inning:m.inning,half:m.half});
 const pa=OPA.createPlateAppearanceState({paIdentity:paId,batterId:roles.batter,approach:'balancedAttack',pitcherRuntime:copy(m.pitcherRuntimeState),context:{gameId:m.id,pitcherId:roles.pitcher,bats:cap.plateApproach.bats,inning:m.inning,half:m.half,outs:m.outs,runners:copy(m.runners),scores:copy(m.scores),hasRunner:false,scoringPosition:false,highLeverage:false,foulContactPolicy:'pitch-pa-lifecycle-v0.1',foulReceiver:{id:roles.catcher,position:'C',source:'professional-world-capability',capabilities:{fielding:receiver.defense.fielding,catching:receiver.defense.catching,reaction:receiver.defense.reaction}}}});
 check(pa.balls===0&&pa.strikes===0&&pa.pitchNumber===0&&pa.pitchHistory.length===0&&!pa.pendingPitch,'NATIVE_DETAILED_OPENING_COUNT_REQUIRED');
 m.offensivePlateAppearanceState=copy(pa);m.countState={granularity:'Pitch',...count(pa),pitchNumber:0};m.pitchWindow=window(m);m.rng={seed:m.simulationSeed,cursor:0};m.detailedEvents=[];m.terminalSettlement=null;return m;}
function checkInit(q){J.validate(q);shape(q,['commandId','type','profile','sourceDigest','expectedPsychologicalSequence','preparationDigest','request','seed'],'INVALID_DETAILED_INITIALIZATION_COMMAND');check(P.id(q.commandId)&&q.type==='initializeProfessionalDetailedPA'&&q.profile===PROFILE,'INVALID_DETAILED_INITIALIZATION_PROFILE');return hash(q);}
function checkCommand(q,s){J.validate(q);shape(q,['commandId','type','profile','matchId','sourceDigest','expectedEventSequence','expectedFrame','expectedPitchWindow','implementationDigest','expectedCount','windowToken','catcherAuthorityDigest','psychologicalBinding','origin','catcherIntent'],'INVALID_DETAILED_PITCH_COMMAND');
 check(P.id(q.commandId)&&q.type==='advanceProfessionalDetailedPitch'&&q.profile===PROFILE&&q.matchId===s.baseSource.matchId&&q.sourceDigest===s.digest&&Number.isSafeInteger(q.expectedEventSequence),'DETAILED_COMMAND_SOURCE_OR_PROFILE_INVALID');A.checkRequest(q,s);return hash(q);}
function openEvent(m,q){return {version:EVENT,type:'detailedPAOpened',matchId:m.id,sourceDigest:m.professionalSource.digest,profile:PROFILE,eventId:m.id+'|detailed|0',sequence:0,paId:m.pitchWindow.paId,pitchWindowId:m.pitchWindow.pitchWindowId,participants:copy(m.pitchWindow.participants),countBefore:null,countAfter:count(m.offensivePlateAppearanceState),rngBefore:copy(m.rng),rngAfter:copy(m.rng),commandId:q.commandId,payloadDigest:hash(q),request:copy(q)};}
function pitchEvent(m,q,production){const p=production.result.event;return {version:EVENT,type:'pitchCountResolved',matchId:m.id,sourceDigest:m.professionalSource.digest,profile:PROFILE,eventId:m.id+'|detailed|'+m.detailedEvents.length,sequence:m.detailedEvents.length,inning:m.inning,half:m.half,paId:m.pitchWindow.paId,pitchWindowId:m.pitchWindow.pitchWindowId,participants:copy(m.pitchWindow.participants),countBefore:count(m.offensivePlateAppearanceState),countAfter:count(production.result.state),rngBefore:copy(m.rng),rngAfter:copy(production.rng),draws:copy(production.draws),commandId:q.commandId,payloadDigest:hash(q),request:copy(q),production:{entry:'OffensivePlateApproach.resolveNextPitch',tactical:'PitcherCatcherTacticalIntegration.createTacticalPitchDecision',realization:'PitchSequencing.createPitchDecision/resolvePitchControl',mentalInitializationDigest:m.professionalSource.mentalInitialization.digest,mode:q.catcherIntent===null?'nativeAutomatic':'humanCatcherIntent',eligibility:copy(m.professionalSource.eligibility),nativeConsumer:copy(production.nativeConsumer)},catcherProvenance:A.provenance(m.professionalSource,q,p),nativePitchEvent:copy(p),nativeStateAfter:copy(production.result.state)};}
function fold(s,events,producer,{allowPendingTerminal=false}={}){let m=initialMatch(s,producer.OPA);check(Array.isArray(events)&&events.length>=1,'DETAILED_OPEN_EVENT_REQUIRED');const q=events[0].request;checkInit(q);
 check(q.sourceDigest===s.psychologicalSource.digest&&q.seed===m.simulationSeed&&q.preparationDigest===s.mentalInitialization.preparationDigest&&equal(events[0],openEvent(m,q)),'DETAILED_OPEN_EVENT_SOURCE_MISMATCH');m.detailedEvents.push(copy(events[0]));
 for(const e of events.slice(1)){
  check(!m.offensivePlateAppearanceState.resultApplied,'EVENT_AFTER_COMPLETED_PA');
  if(e.type==='plateAppearance'){Terminal.validateAndApply(m,e);continue;}
  check(!m.offensivePlateAppearanceState.completed,'TERMINAL_GROUP_NOT_CLOSED');
  const before=m.offensivePlateAppearanceState;checkCommand(e.request,s);const w=window(m);check(e.request.expectedEventSequence===m.detailedEvents.length&&equal(e.request.expectedFrame,P.lifecycle.frame(m))&&equal(e.request.expectedPitchWindow,w)&&equal(e.request.expectedCount,count(before))&&e.request.windowToken===A.windowToken(m),'DETAILED_EVENT_COMMAND_STALE');
  check(equal(e.production.nativeConsumer,A.consumer(e.request)),'NATIVE_HUMAN_CONSUMER_WITNESS_MISMATCH');
  const p=e.nativePitchEvent,next=e.nativeStateAfter,terminal=Terminal.supported(m,e);check(p&&next&&(!next.completed||terminal)&&!next.awaitingDefense&&(!next.result||terminal)&&!next.resultApplied&&!next.pendingPitch&&(!p.paResult||terminal)&&!next.safetyFallbackUsed,'DETAILED_TERMINAL_SETTLEMENT_NOT_ADMITTED');
  check(['ball','calledStrike','swingingStrike','foul','foulTip'].includes(p.pitchResult)&&p.pitch.pitchId===w.pitchWindowId&&p.pitch.paIdentity===w.paId&&p.pitch.pitcherId===w.participants.pitcher.actorId&&p.pitchNumber===before.pitchNumber+1,'DETAILED_NATIVE_PITCH_ID_OR_RESULT_INVALID');
  assertNativeResult(p,next.completed?next:null);check(equal(p.countBefore,count(before))&&equal(p.countAfter,count(next))&&next.balls<=(terminal?4:3)&&next.strikes<3,'DETAILED_COUNT_EVENT_MISMATCH');
  const delta={balls:p.pitchResult==='ball'?1:0,strikes:['calledStrike','swingingStrike','foulTip'].includes(p.pitchResult)||p.pitchResult==='foul'&&before.strikes<2?1:0};
  check(next.balls===before.balls+delta.balls&&next.strikes===before.strikes+delta.strikes,'DETAILED_NATIVE_COUNT_TRANSITION_INVALID');
  check(p.pitch.generatorAuthority==='pitchSequencingCoreSprintA'&&p.pitch.pitchTacticalState&&equal(p.pitch.pitcherSequencingTrace.mentalStateAfter,s.psychologicalSource.initialMentalState)&&equal(p.pitch.pitcherSequencingTrace.responseProfile,s.psychologicalSource.responseProfile)&&equal(p.pitch.pitcherSequencingTrace.processState,m.pitcherRuntimeState.processState),'DETAILED_NATIVE_PRODUCER_PROVENANCE_INVALID');
  const recognition=copy(before.recognitionSummary),execution=copy(before.swingExecutionSummary);recognition[p.recognition.correct?'correct':'misread']++;
  if(p.recognition.correct&&p.pitch.pitchLocationClass==='chasePitch')recognition.chaseRecognized++;if(p.recognition.correct&&p.pitch.pitchLocationClass==='hitterPitch')recognition.hitterPitchRecognized++;
  execution[p.action==='take'?'takes':'swings']++;if(p.pitchResult==='swingingStrike')execution.whiffs++;if(['foul','foulTip'].includes(p.pitchResult))execution.fouls++;
  const feedback=producer.Tactical.recordPitchTacticalFeedback(p.pitch.pitchTacticalState,p);check(equal(feedback,p.tacticalFeedback),'DETAILED_TACTICAL_FEEDBACK_MISMATCH');
  let expected={...copy(before),balls:next.balls,strikes:next.strikes,completed:terminal,result:terminal?'walk':'',pitchNumber:before.pitchNumber+1,pendingPitch:null,pitchHistory:[...copy(before.pitchHistory),copy(p)],tacticalSequenceHistory:[...copy(before.tacticalSequenceHistory),copy(feedback)].slice(-6),recognitionSummary:recognition,swingExecutionSummary:execution};expected={...expected,...producer.OPA.summarizeQualities(expected)};
  check(equal(producer.OPA.createPlateAppearanceState(expected),next),'DETAILED_NATIVE_STATE_FOLD_MISMATCH');producer.validateDraws(e.draws,m.rng,e.rngAfter);
  check(e.draws.some(d=>d.owner==='pitcher-catcher-tactical-integration.js')&&e.draws.some(d=>d.owner==='pitch-sequencing.js')&&e.draws.some(d=>d.owner==='offensive-plate-approach.js'),'DETAILED_REQUIRED_NATIVE_SAMPLERS_MISSING');
  check(equal(e,pitchEvent(m,e.request,{result:{event:p,state:next},rng:e.rngAfter,draws:e.draws,nativeConsumer:e.production.nativeConsumer})),'DETAILED_EVENT_ENVELOPE_MISMATCH');
  m.offensivePlateAppearanceState=copy(next);m.countState={granularity:'Pitch',...count(next),pitchNumber:next.pitchNumber};m.rng=copy(e.rngAfter);m.pitchWindow=terminal?null:window(m);m.detailedEvents.push(copy(e));
 }
 check(!m.offensivePlateAppearanceState.completed||m.offensivePlateAppearanceState.resultApplied||allowPendingTerminal,'INCOMPLETE_TERMINAL_EVENT_GROUP');
 return m;}
module.exports=Object.freeze({PROFILE,SOURCE,EVENT,SNAPSHOT,FORMAT,validateSource,makeSource,participants,count,window,initialMatch,checkInit,checkCommand,openEvent,pitchEvent,fold});
