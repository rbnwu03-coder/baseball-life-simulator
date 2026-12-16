'use strict';
const Integrity=require('./integrity.cjs');
const W=require('../runtime/baseline/baseline/upstream/baseline/runtime/world-result.cjs'),P=require('./provenance.cjs'),J=P.J,{check,shape,hash}=P,{copy,equal,freeze}=J;
const VERSION='professional-fast-match-runtime-snapshot/0.5-A';
const FIELDS=['version','implementationDigest','scope','seasonId','scheduleEntryId','matchId','sourceDigest','ownerInputDigest','rulesVersion','sourceRevisions','initializationPolicy','request','compiled','seed','revision','expectedState','match','receipts','integrity'];
const REQUIRED='id matchContext ruleSetId rules ruleSetWarning professionalSource inning half outs scores runners offenseTeam defenseTeam currentBatter battingOrderIndex tiebreakHalfInitialization halfInningResolved simulationPhase simulationCursor simulationSeed simulationLog presentedEventCursor scoreboardRevealHalfIndex regulationInnings lineScore gameRecord rosters pitcherRuntimeState pitcherSequencingDebugTrace pitcherObservableHistory pitcherTacticalSequenceHistory pitcherTacticalDebugTrace batterAnticipationState prePitchPlanningState offensivePlateAppearanceState pendingOffensiveOpportunity offensivePlayerAgencyState offensiveTacticalActionState offensiveBuntPAState buntBallInPlayState pendingDefensiveResumeState lastDefensiveResolution pendingHalfInningTermination catcherDecisionState catcherReassessmentTrigger settled pendingGameSettlement eventSettlementApplied developmentPresentationCompleted completed performanceEvidence activeSituation currentDomain protagonistRunnerLocation countState runtimePersistence'.split(' ');
const OPTIONAL='ordinaryDefensivePlateAppearanceState plateDecisionState thirdStrikeDefensivePitchState thirdStrikeReceptionState thirdStrikeContinuationState gameEnding worldSettlement endingBlocker detailedHandoff segmentSources'.split(' ');
function implementationDigest(engine){return Integrity.runtimeDigest();}
function expected(source,frame){const roles=P.lifecycle.assignment(source,frame);return {...copy(frame),activePitcherId:roles.pitcher,activeCatcherId:roles.catcher};}
function revisions(s){return {scheduleRevision:s.scheduleRevision,rosterRevisionId:s.rosterRevisionId,worldPoint:copy(s.worldPoint),actorBindingsDigest:hash(s.actorBindings)};}
function seal(body){return freeze({...copy(body),integrity:{algorithm:'SHA-256',checksum:hash(body)}});}
function make(engine,{request,compiled,seed,match,receipts,profile=null}){const s=match.professionalSource;if(profile)check(Integrity.acceptsRuntimeDigest(profile),'RUNTIME_IMPLEMENTATION_MISMATCH');
 return seal({version:VERSION,implementationDigest:profile||implementationDigest(engine),scope:copy(s.scope),seasonId:s.seasonId,scheduleEntryId:s.scheduleEntryId,matchId:s.matchId,sourceDigest:s.digest,ownerInputDigest:s.ownerInputDigest,rulesVersion:s.rules.version,sourceRevisions:revisions(s),initializationPolicy:copy(s.initializationPolicy),request:copy(request),compiled:copy(compiled),seed,revision:Object.keys(receipts).length,expectedState:expected(s,P.lifecycle.frame(match)),match:copy(match),receipts:copy(receipts)});
}
function admit(snapshot,{engine,expectedScope,worldSource,foundationOwner}){
 J.validate(snapshot);shape(snapshot,FIELDS,'INVALID_RUNTIME_SNAPSHOT_SHAPE');check(snapshot.version===VERSION||snapshot.version==='professional-live-pitch-runtime-snapshot/0.4-H'&&snapshot.implementationDigest===require('../compat-h.cjs').digest()||snapshot.version==='professional-native-single-runtime-snapshot/0.4-G'&&snapshot.implementationDigest===require('../compat-g.cjs').digest()||snapshot.version==='professional-committed-fork-runtime-snapshot/0.4-E.1'&&snapshot.implementationDigest===require('../compat.cjs').digest()||snapshot.version==='professional-mixed-detailed-segment-runtime-snapshot/1.0'&&snapshot.implementationDigest===require('../previous.cjs').digest()||snapshot.version==='professional-detailed-handoff-runtime-snapshot/0.1'&&snapshot.implementationDigest===require('../baseline.cjs').load('bip-runtime/integrity.cjs').digest(),'UNSUPPORTED_RUNTIME_SNAPSHOT_VERSION');
 shape(snapshot.integrity,['algorithm','checksum'],'INVALID_RUNTIME_SNAPSHOT_INTEGRITY');const {integrity,...body}=snapshot;
 check(integrity.algorithm==='SHA-256'&&/^[0-9a-f]{64}$/.test(integrity.checksum)&&hash(body)===integrity.checksum,'RUNTIME_SNAPSHOT_CHECKSUM_MISMATCH');
 check(Integrity.acceptsRuntimeDigest(snapshot.implementationDigest)||snapshot.version==='professional-native-single-runtime-snapshot/0.4-G'&&snapshot.implementationDigest===require('../compat-g.cjs').digest()||snapshot.version==='professional-committed-fork-runtime-snapshot/0.4-E.1'&&snapshot.implementationDigest===require('../compat.cjs').digest()||snapshot.version==='professional-mixed-detailed-segment-runtime-snapshot/1.0'&&snapshot.implementationDigest===require('../previous.cjs').digest()||snapshot.version==='professional-detailed-handoff-runtime-snapshot/0.1'&&snapshot.implementationDigest===require('../baseline.cjs').load('bip-runtime/integrity.cjs').digest(),'RUNTIME_IMPLEMENTATION_MISMATCH');
 W.validate(worldSource,{expectedScope});check(equal(snapshot.scope,expectedScope)&&equal(snapshot.scope,worldSource.world.scope),'RUNTIME_SCOPE_MISMATCH');
 const s=snapshot.match.professionalSource;P.validateSource(s);
 check(snapshot.seed===s.initializationPolicy.seed&&snapshot.seed>0&&snapshot.seed<=999983,'RUNTIME_SEED_MISMATCH');
 const pins={scope:s.scope,seasonId:s.seasonId,scheduleEntryId:s.scheduleEntryId,matchId:s.matchId,sourceDigest:s.digest,ownerInputDigest:s.ownerInputDigest,rulesVersion:s.rules.version,sourceRevisions:revisions(s),initializationPolicy:s.initializationPolicy};
 for(const [k,v]of Object.entries(pins))check(equal(snapshot[k],v),'RUNTIME_SNAPSHOT_SOURCE_PINS_MISMATCH');
 check(snapshot.revision===Object.keys(snapshot.receipts).length&&equal(snapshot.expectedState,expected(s,P.lifecycle.frame(snapshot.match))),'RUNTIME_SNAPSHOT_REVISION_OR_EXPECTATION_MISMATCH');
 check(equal(P.fromInput(W.compile(worldSource,snapshot.request),snapshot.initializationPolicy),s)&&hash(snapshot.compiled)===s.ownerInputDigest,'RUNTIME_OWNER_INPUT_MISMATCH');
 const pin=worldSource.world.resultAuthority.sourcePins.find(p=>p.matchId===s.matchId&&p.scheduleEntryId===s.scheduleEntryId);
 check(pin&&pin.sourceDigest===s.digest&&pin.ownerInputDigest===s.ownerInputDigest,'RUNTIME_WORLD_SOURCE_NOT_ADMITTED');
 check(equal(foundationOwner.inspect(),W.readFoundation(worldSource)),'RUNTIME_OWNER_REBIND_MISMATCH');
 return freeze(copy(snapshot));
}
function validateReceipts(m,receipts,stream,parse){
 const source=m.professionalSource,groups=m.detailedHandoff?stream.commands:stream.commands.slice(1),keys=groups.map(g=>g.id).sort();
 check(equal(Object.keys(receipts).sort(),keys),'RUNTIME_COMMAND_RECEIPT_SET_MISMATCH');
 for(const g of groups){const r=receipts[g.id];shape(r,['commandId','payloadDigest','sourceDigest','request','granularity','result','eventSequenceBefore','eventSequenceAfter','rng','eventIds','stateAfterDigest'],'INVALID_RUNTIME_RECEIPT');
  shape(r.rng,['seed','cursorBefore','cursorAfter'],'INVALID_RUNTIME_RECEIPT_RNG');
  const first=m.simulationLog.find(e=>e.eventId===g.eventIds[0]),last=m.simulationLog.find(e=>e.eventId===g.eventIds.at(-1)),pa=m.simulationLog.find(e=>e.professional?.commandId===g.id&&e.type==='plateAppearance');
  check(parse(r.request)===g.payloadDigest&&r.commandId===g.id&&r.request.commandId===g.id&&r.request.type===g.type&&r.payloadDigest===g.payloadDigest&&r.sourceDigest===source.digest,'RUNTIME_RECEIPT_COMMAND_MISMATCH');
  check(equal(r.request.expectedState,expected(source,g.before))&&r.request.expectedEventSequence===first.sequence,'RUNTIME_RECEIPT_EXPECTATION_MISMATCH');
  const after=stream.timeline[last.sequence].afterCompletedCommand;
  check(after&&r.stateAfterDigest===hash(after)&&r.eventSequenceBefore===first.sequence&&r.eventSequenceAfter===last.sequence+1&&equal(r.eventIds,g.eventIds),'RUNTIME_RECEIPT_EVENT_STATE_MISMATCH');
  check(equal(r.rng,{seed:source.initializationPolicy.seed,cursorBefore:g.cursorBefore,cursorAfter:last.professional.rng.cursorAfter}),'RUNTIME_RECEIPT_CURSOR_MISMATCH');
  check(r.granularity===(last.type==='gameEnd'?'MatchCompletion':g.type==='advanceHalfInning'?'HalfInningTransition':'PlateAppearance')&&equal(r.result,pa?{batterId:pa.batterId,result:pa.result}:true),'RUNTIME_RECEIPT_RESULT_MISMATCH');
 }
}
function validateMatch(engine,{match:m,compiled,initializationDigest}){
 const before=hash(m),s=m.professionalSource,keys=Object.keys(m);for(const source of m.segmentSources||[])require('../bip-runtime/segment-registry.cjs').register(source);
 check(REQUIRED.every(k=>Object.hasOwn(m,k))&&keys.every(k=>REQUIRED.includes(k)||OPTIONAL.includes(k)),'RUNTIME_MATCH_FIELDS_INCOMPLETE_OR_UNKNOWN');
 check(equal(m.matchContext,compiled.matchContext)&&m.ruleSetId===s.ruleSetId&&equal(m.rules,s.rules)&&m.ruleSetWarning===''&&equal(m.rosters,P.rosters(s)),'RUNTIME_MATCH_RULES_OR_ROSTERS_MISMATCH');
 const entry=m.simulationLog[0];if(m.detailedHandoff){require('./handoff.cjs').validate(m.detailedHandoff);check(equal(m.detailedHandoff.detailedMatch.professionalSource.baseSource,s),'HANDOFF_SNAPSHOT_SOURCE_MISMATCH');}else check(entry.professional.commandId==='native-initialize:'+s.digest.slice(0,32)&&entry.professional.payloadDigest===initializationDigest,'RUNTIME_INITIALIZATION_PROOF_MISMATCH');
 // Unsupported pending paths cannot be smuggled in as serializable JSON.
 const Native=require('../runtime/baseline/baseline/upstream/baseline/engine/native-match-state.js');
 for(const [k,v]of Object.entries(Native.pending()))if(k!=='pendingHalfInningTermination')check(equal(m[k],v),'RUNTIME_UNSUPPORTED_PENDING_STATE');
 for(const k of OPTIONAL.slice(0,5))if(Object.hasOwn(m,k))check(m[k]===null,'RUNTIME_UNSUPPORTED_PENDING_STATE');
 check(m.activeSituation===null&&m.tiebreakHalfInitialization===null&&m.halfInningResolved===false&&m.presentedEventCursor===0&&m.scoreboardRevealHalfIndex===0,'RUNTIME_UNSUPPORTED_PRESENTATION_OR_TIEBREAK_STATE');
 check(m.eventSettlementApplied===false&&m.developmentPresentationCompleted===false&&m.settled===false&&m.pendingGameSettlement===''&&m.runtimePersistence==='RUNTIME_PERSISTENCE_NOT_VERIFIED','RUNTIME_LEGACY_SIDE_EFFECT_STATE_INVALID');
 check(m.currentDomain===(m.completed?'complete':'flow')&&m.simulationPhase===(m.completed?'complete':'full_match_flow'),'RUNTIME_PHASE_MISMATCH');
 if(!m.completed)check(!Object.hasOwn(m,'worldSettlement')&&!Object.hasOwn(m,'gameEnding'),'RUNTIME_PREMATURE_ENDING_MARKER');
 const protagonist=s.actorBindings.find(b=>b.personId===s.protagonistPersonId);check(m.protagonistRunnerLocation===m.runners.indexOf(protagonist.actorId),'RUNTIME_PROTAGONIST_RUNNER_MISMATCH');
 const actors=[...new Set(m.simulationLog.flatMap(e=>[e.type==='plateAppearance'?e.batterId:null,e.type==='run'?e.runnerId:null]).filter(Boolean))],performance={};
 for(const actor of actors){const line=m.gameRecord.playerLines[P.binding(s,actor).personId].batting;performance[actor]={plateAppearances:line.PA,hits:line.H,walks:line.BB,runsScored:line.R,runsBattedIn:line.RBI,defensiveInvolvements:0};}
 check(equal(m.performanceEvidence,performance),'RUNTIME_PERFORMANCE_EVIDENCE_MISMATCH');
 // Normalize only a detached record, compare, discard; never install replayed stats.
 const normalized=engine.record.normalizeGameRecord(copy(m.gameRecord),{professionalSource:s});
 check(equal(J.copy(normalized),m.gameRecord),'RUNTIME_GAMERECORD_NORMALIZE_MISMATCH');
 check(hash(m)===before,'RUNTIME_VALIDATION_MUTATED_SNAPSHOT');return true;
}
module.exports=Object.freeze({VERSION,FIELDS,REQUIRED,OPTIONAL,implementationDigest,expected,make,admit,validateReceipts,validateMatch,seal});
