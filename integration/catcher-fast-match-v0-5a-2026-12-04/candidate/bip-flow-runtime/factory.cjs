'use strict';
const P=require('./provenance.cjs'),Snapshot=require('./snapshot.cjs'),{J,check,hash,shape,lifecycle:L}=P;
const Host=require('../runtime/baseline/baseline/upstream/baseline/foundation/host-seam.js'),Rules=require('../runtime/baseline/baseline/upstream/baseline/engine/professional-rules.js'),{createEngine}=require('./engine.cjs'),factories=new WeakMap();
function createFactory({owner,testOnlyFault=null}={}){
 check(owner&&typeof owner.inspect==='function','CANONICAL_WORLD_OWNER_REQUIRED');if(factories.has(owner)){check(testOnlyFault===null,'FACTORY_ALREADY_BOUND_TO_OWNER');return factories.get(owner);}
 const seam=Host.createHostSeam({owner}),fault=stage=>{if(testOnlyFault)testOnlyFault(Object.freeze({classification:'TEST_ONLY_ABORT_HOOK_NO_RESULT_INPUT',stage}));},engine=createEngine({testOnlyFault:fault});let runtime=null,initDigest=null,building=false;
 function createInternal({request,compiled,seed,saved=null,handoff=null,groupToken=null}){
  seam.verifyCurrent(request,compiled);check(Number.isSafeInteger(seed)&&seed>0&&seed<=999983,'EXPLICIT_NATIVE_SEED_REQUIRED');request=J.freeze(J.copy(request));compiled=J.freeze(J.copy(compiled));
  const key=hash({request,compiled,seed});if(runtime){check(key===initDigest,'NATIVE_INITIALIZATION_CONFLICT');return runtime;}
  const policy={version:'professional-native-pa-initialization/0.3',seed,granularity:'PlateAppearance',count:'NOT_MODELED_COMPRESSED_PA',fatigue:'NOT_CONSUMED_COMPRESSED_PA',mentalProcess:'NOT_CONSUMED_COMPRESSED_PA'};
  const source=P.fromInput(compiled,policy);let candidate;
  if(saved){candidate=J.copy(saved.match);if(candidate.detailedHandoff)P.registerBoundary(candidate.detailedHandoff);for(const source of candidate.segmentSources||[])require('../bip-runtime/segment-registry.cjs').register(source);}else if(handoff){candidate=require("./handoff.cjs").materialize(engine,source,J.copy(compiled.matchContext),handoff);}else {candidate=engine.initializeState(source,J.copy(compiled.matchContext));
  candidate.gameRecord=engine.record.createGameRecord({matchOrigin:'professionalSeason',professionalSource:source,gameId:source.matchId,homeTeamId:source.homeClubId,awayTeamId:source.awayClubId,inningsScheduled:9,rosters:candidate.rosters});
  engine.bridge.withTicket(candidate,{mode:'initialize',commandType:'initialize',commandId:'native-initialize:'+source.digest.slice(0,32),payloadDigest:key},()=>engine.entry(candidate));
  fault('after-native-initialization');}
  seam.verifyCurrent(request,compiled);let live=J.freeze({match:J.copy(candidate),receipts:saved?J.copy(saved.receipts):{}}),committedLive=null;const forks=new WeakMap(),detailedForks=new WeakMap();
  if(saved)Snapshot.validateMatch(engine,{match:live.match,compiled,initializationDigest:key});
  function validate(m){P.validateSource(m.professionalSource);check(J.equal(m.professionalSource,source)&&m.id===source.matchId&&m.simulationSeed===seed&&m.regulationInnings===9,'MATCH_SOURCE_PINS_CHANGED');
   check(!m.settled&&!m.pendingGameSettlement&&!m.activeSituation&&!m.offensivePlateAppearanceState&&!m.pitcherRuntimeState,'PROFESSIONAL_UNSUPPORTED_LIFECYCLE_STATE');
   Rules.validateMatch(m);engine.integrity(m);check(J.equal(m.countState,{granularity:'PlateAppearance',balls:null,strikes:null,pitchNumber:null}),'COMPRESSED_COUNT_MUST_REMAIN_UNMODELED');
   check(J.equal(m.simulationLog,m.gameRecord.professionalEvents)&&J.equal(P.sourceOf(m.gameRecord),source),'MATCH_RECORD_SOURCE_OR_EVENTS_MISMATCH');
   const stream=engine.verifyRecord(m);check(J.equal(L.frame(m),stream.frame)&&m.simulationCursor===stream.cursor&&(m.segmentSources?.length?true:m.detailedHandoff?m.simulationCursor===m.detailedHandoff.rngAfter.cursor+stream.paCount-1:stream.paCount===m.simulationCursor),'MATCH_EVENT_STATE_RNG_MISMATCH');
   check(stream.completed===m.completed&&(stream.blocker||null)===(m.endingBlocker||null),'MATCH_COMPLETION_OR_BLOCKER_MISMATCH');if(m.completed)P.validateCompletedMatch(m);else check(!m.gameEnding,'PARTIAL_ENDING_NOT_COMMITTED');
   const lastPA=m.simulationLog.filter(e=>e.type==='plateAppearance').at(-1),pending=m.outs===3&&!m.completed?lastPA?.thirdOutResolution:null;
   check(J.equal(m.pendingHalfInningTermination||null,pending),'PENDING_THIRD_OUT_SETTLEMENT_MISMATCH');
   for(const side of ['home','away']){
    check(m.scores[side]===m.gameRecord.totals[side].runs,'MATCH_RECORD_SCORE_MISMATCH');
    for(let i=0;i<m.lineScore[side].length;i++){const n=m.lineScore[side][i];if(n!==null)check(n===(m.gameRecord.inningLines.find(l=>l.inning===i+1)?.[side==='home'?'homeRuns':'awayRuns']||0),'MATCH_RECORD_INNING_SCORE_MISMATCH');}
   }
   return stream;
  }
  // A live certificate covers precisely the detailed prefix and original
  // Record delta. JSON restore always takes validate/Snapshot full admission.
  function validateResident(m,expectedFrame,expectedCursor){
   check(J.equal(m.professionalSource,source)&&m.id===source.matchId&&m.simulationSeed===seed&&m.regulationInnings===9,'LIVE_MATCH_SOURCE_PINS_CHANGED');
   check(!m.settled&&!m.pendingGameSettlement&&!m.activeSituation&&!m.offensivePlateAppearanceState&&!m.pitcherRuntimeState&&!m.completed&&!m.gameEnding,'LIVE_MATCH_UNSUPPORTED_LIFECYCLE_STATE');
   Rules.validateMatch(m);engine.integrity(m);check(J.equal(m.countState,{granularity:'PlateAppearance',balls:null,strikes:null,pitchNumber:null}),'COMPRESSED_COUNT_MUST_REMAIN_UNMODELED');
   check(J.equal(L.frame(m),expectedFrame)&&m.simulationCursor===expectedCursor,'LIVE_MATCH_FRAME_OR_RNG_MISMATCH');
   check(J.equal(m.simulationLog,m.gameRecord.professionalEvents)&&J.equal(P.sourceOf(m.gameRecord),source),'LIVE_MATCH_RECORD_SOURCE_OR_EVENTS_MISMATCH');
   check(engine.record.getIntegrityIssues(m.gameRecord).length===0,'LIVE_MATCH_RECORD_INTEGRITY_FAILED');
   check(require('../runtime/baseline/baseline/upstream/baseline/engine/official-scoring.js').validate(P.scoringView(m.gameRecord)).status==='valid','LIVE_MATCH_SCORER_RECEIPT_INVALID');
   for(const side of ['home','away']){check(m.scores[side]===m.gameRecord.totals[side].runs,'MATCH_RECORD_SCORE_MISMATCH');for(let i=0;i<m.lineScore[side].length;i++){const n=m.lineScore[side][i];if(n!==null)check(n===(m.gameRecord.inningLines.find(l=>l.inning===i+1)?.[side==='home'?'homeRuns':'awayRuns']||0),'MATCH_RECORD_INNING_SCORE_MISMATCH');}}
   return true;
  }
  if(groupToken){check(handoff&&!saved&&Object.keys(live.receipts).length===0,'LIVE_HANDOFF_INITIALIZATION_ONLY');require('../bip-runtime/live-record.cjs').verifyTerminal(groupToken,handoff.detailedMatch);validateResident(live.match,handoff.frameAfter,handoff.rngAfter.cursor);}else {const initialStream=validate(live.match);validateReceipts(live.match,live.receipts,initialStream);}
  check(engine.accessorAudit(live.match).length===source.actorBindings.length,'INCOMPLETE_NATIVE_CAPABILITY_ACCESSORS');committedLive=live;
  function assertCommitted(){check(committedLive===live&&Object.isFrozen(live.match)&&Object.isFrozen(live.receipts),'FORK_REQUIRES_VERIFIED_COMMITTED_STATE');}
  function expectation(m){const f=L.frame(m),roles=L.assignment(source,f);return {...f,activePitcherId:roles.pitcher,activeCatcherId:roles.catcher};}
  function parse(q){J.validate(q);shape(q,['commandId','type','matchId','expectedEventSequence','sourceDigest','expectedState','strategy'],'INVALID_NATIVE_COMMAND');
   check(q.commandId!==(candidate.simulationLog[0].professional?.commandId||candidate.simulationLog[0].commandId),'RESERVED_NATIVE_INITIALIZATION_COMMAND_ID');
   check(!candidate.detailedHandoff||!candidate.simulationLog.slice(0,candidate.detailedHandoff.prefixLength).some(e=>e.commandId===q.commandId),'HANDOFF_PREFIX_COMMAND_ID_RESERVED');check(P.id(q.commandId)&&['advanceCompressedPlateAppearance','advanceHalfInning'].includes(q.type)&&q.matchId===source.matchId&&Number.isSafeInteger(q.expectedEventSequence)&&q.expectedEventSequence>=0&&q.sourceDigest===source.digest,'NATIVE_COMMAND_SOURCE_OR_TYPE_INVALID');
   shape(q.strategy,['classification','mode'],'INVALID_NATIVE_STRATEGY');check(q.strategy.classification==='EXPLICIT_TEST_HOST_STRATEGY'&&q.strategy.mode==='nativeAutomatic','NATIVE_STRATEGY_NOT_ADMITTED');return hash(q);
  }
  function validateReceipts(m,receipts,stream){const groups=stream.commands.filter(g=>g.eventIds[0]!==m.simulationLog[0].eventId);
   check(groups.length===Object.keys(receipts).length,'COMMAND_RECEIPT_EVENT_LEDGER_MISMATCH');
   for(const g of groups){const r=receipts[g.id];check(r&&r.commandId===g.id&&r.payloadDigest===g.payloadDigest&&hash(r.request)===r.payloadDigest&&J.equal(r.eventIds,g.eventIds)&&r.sourceDigest===source.digest,'COMMAND_RECEIPT_PAYLOAD_MISMATCH');
    check(r.request.expectedEventSequence===m.simulationLog.find(e=>e.eventId===g.eventIds[0]).sequence&&r.rng.cursorBefore===g.cursorBefore&&r.rng.cursorAfter===m.simulationLog.find(e=>e.eventId===g.eventIds.at(-1)).professional.rng.cursorAfter,'COMMAND_RECEIPT_CURSOR_SEQUENCE_MISMATCH');
   }Snapshot.validateReceipts(m,receipts,stream,parse);return true;
  }
  function preflightInternal(q){const digest=parse(q),old=Object.hasOwn(live.receipts,q.commandId)?live.receipts[q.commandId]:null;
   if(old){check(old.payloadDigest===digest,'COMMAND_ID_PAYLOAD_CONFLICT');return {duplicate:true,receipt:old};}
   check(!live.match.completed,'PROFESSIONAL_MATCH_COMPLETED_LOCKED');const sources=live.match.segmentSources||[];if(sources.length){const current=sources.at(-1);check(live.match.simulationLog.some(e=>e.sourceDigest===current.digest&&e.type==='plateAppearance'),'DETAILED_SEGMENT_STILL_ACTIVE');}check(!live.match.endingBlocker,live.match.endingBlocker||'ENDING_POLICY_BLOCKED');
   seam.verifyCurrent(request,compiled);assertCommitted();
   check(q.expectedEventSequence===live.match.simulationLog.length,'STALE_NATIVE_EVENT_SEQUENCE');check(J.equal(q.expectedState,expectation(live.match)),'STALE_NATIVE_FRAME_OR_ACTOR');
   if(q.type==='advanceCompressedPlateAppearance')check(live.match.outs<3,'NATIVE_HALF_TRANSITION_REQUIRED');
   else check(live.match.outs===3&&live.match.pendingHalfInningTermination?.halfInningEnded,'NATIVE_THIRD_OUT_REQUIRED');
   return {duplicate:false,payloadDigest:digest};
  }
  function submitInternal(q,stageOnly=false){const ready=preflightInternal(q);if(ready.duplicate)return stageOnly?{next:live,receipt:J.freeze(J.copy(ready.receipt)),duplicate:true}:J.freeze(J.copy(ready.receipt));
   const next=J.copy(live.match),before={eventSequence:next.simulationLog.length,cursor:next.simulationCursor};fault('before-native-calculation');
   const result=engine.bridge.withTicket(next,{mode:'command',commandType:q.type,commandId:q.commandId,payloadDigest:ready.payloadDigest},()=>q.type==='advanceHalfInning'?engine.transition(next):engine.advance(next));
   check(result,'NATIVE_COMMAND_DID_NOT_ADVANCE');fault('after-native-event-before-commit');seam.verifyCurrent(request,compiled);const nextStream=validate(next);
   check(J.equal(next.simulationLog.slice(0,before.eventSequence),live.match.simulationLog),'FORK_REWROTE_COMMITTED_LEDGER');
   const events=next.simulationLog.slice(before.eventSequence),pa=events.filter(e=>e.type==='plateAppearance'),transition=q.type==='advanceHalfInning';
   check(next.simulationCursor===before.cursor+(transition?0:1)&&events.length>0,'NATIVE_COMMAND_RNG_DELTA_INVALID');
   if(transition)check(J.equal(events.map(e=>e.type),['halfInningEnd',next.completed?'gameEnd':'sideChange'])&&pa.length===0,'NATIVE_HALF_TRANSITION_EVENT_MISMATCH');
   else check(pa.length===1&&pa[0].batterId===result.batterId&&pa[0].result===result.result,'NATIVE_PA_STATE_RESULT_MISMATCH');
   check(events.every(e=>e.professional.commandId===q.commandId&&e.professional.commandType===q.type&&e.professional.payloadDigest===ready.payloadDigest&&e.professional.sourceDigest===source.digest&&e.professional.rng.cursorBefore===before.cursor&&e.professional.rng.cursorAfter===next.simulationCursor),'COMMAND_EVENT_PROVENANCE_MISMATCH');
   const receipt=J.freeze({commandId:q.commandId,payloadDigest:ready.payloadDigest,sourceDigest:source.digest,request:J.copy(q),granularity:next.completed?'MatchCompletion':transition?'HalfInningTransition':'PlateAppearance',result:J.copy(result),eventSequenceBefore:before.eventSequence,eventSequenceAfter:next.simulationLog.length,
    rng:{seed,cursorBefore:before.cursor,cursorAfter:next.simulationCursor},eventIds:events.map(e=>e.eventId),stateAfterDigest:hash(L.frame(next))});
   const receipts={...live.receipts,[q.commandId]:receipt};validateReceipts(next,receipts,nextStream);const committed=J.freeze({match:next,receipts});if(stageOnly)return {next:committed,receipt:J.freeze(J.copy(receipt)),duplicate:false};live=committed;committedLive=live;return J.freeze(J.copy(receipt));
  }
  function appendDetailedGroup({source:segment,events,detailed}){
   check(!submitting&&!building&&!live.match.completed,'SEGMENT_APPEND_NOT_AT_BOUNDARY');require('../bip-runtime/segment-registry.cjs').register(segment);
   const next=J.copy(live.match),oldPrefix=J.copy(next.simulationLog),existing=next.segmentSources||[];
   if(!existing.some(s=>s.digest===segment.digest)){check(events[0]?.type==='detailedPAOpened'&&segment.segmentAdmission.startEventSequence===next.simulationLog.length,'SEGMENT_OPEN_AT_WRONG_SEQUENCE');next.segmentSources=[...existing,J.copy(segment)];next.gameRecord.segmentSources=J.copy(next.segmentSources);next.gameRecord.mixedLedgerVersion='professional-mixed-match-ledger/1.0';}
   else check(existing.at(-1).digest===segment.digest,'SEGMENT_IS_NOT_CURRENT');
   const t0=J.copy(engine.bridge.telemetry);
   for(const event of events){check(event.sequence===next.simulationLog.length&&event.sourceDigest===segment.digest,'SEGMENT_EVENT_SEQUENCE_OR_SOURCE');engine.record.recordEvent(next.gameRecord,J.copy(event),{professionalSource:source});next.simulationLog.push(J.copy(event));}
   Object.assign(next,J.copy(L.frame(detailed)));next.simulationCursor=detailed.rng.cursor;
   const terminal=events.find(e=>e.type==='plateAppearance');if(terminal){engine.context.__segmentMatch=next;engine.context.__segmentTerminal=terminal;try{engine.run('recordHighSchoolMatchPlateAppearanceEvidence(__segmentMatch,__segmentTerminal.batterId,__segmentTerminal.result,__segmentTerminal.runsBattedIn)');}finally{delete engine.context.__segmentMatch;delete engine.context.__segmentTerminal;}}
   engine.bridge.syncRunner(next);check(J.equal(next.simulationLog.slice(0,oldPrefix.length),oldPrefix),'SEGMENT_REWROTE_COMMITTED_LEDGER');check(J.equal(t0,engine.bridge.telemetry),'SEGMENT_APPEND_INVOKED_COMPRESSED_OR_RNG');
   fault('segment-before-ledger-install');const stream=validate(next);validateReceipts(next,live.receipts,stream);Snapshot.validateMatch(engine,{match:next,compiled,initializationDigest:key});live=J.freeze({match:next,receipts:live.receipts});committedLive=live;return J.freeze(J.copy(next));
  }
  function forkDetailedGroup({source:segment,events,detailed,groupToken}){
   check(!submitting&&!building&&!live.match.completed,'SEGMENT_APPEND_NOT_AT_BOUNDARY');assertCommitted();
   const Live=require('../bip-runtime/live-transaction.cjs'),group=Live.readGroup(groupToken),base=live;
   check(J.equal(segment,group.source)&&J.equal(events,group.events)&&J.equal(detailed,group.after),'LIVE_DETAILED_GROUP_CAPABILITY_MISMATCH');
   check(J.equal(group.recordBefore,base.match.gameRecord)&&J.equal(L.frame(group.before),L.frame(base.match))&&group.before.rng.cursor===base.match.simulationCursor,'LIVE_DETAILED_GROUP_BASE_MISMATCH');
   const sources=base.match.segmentSources||[];check(sources.at(-1)?.digest===segment.digest,'LIVE_DETAILED_SEGMENT_NOT_CURRENT');require('../bip-runtime/segment-registry.cjs').register(segment);
   check(J.equal(base.match.simulationLog.filter(e=>e.sourceDigest===segment.digest),group.before.detailedEvents),'LIVE_DETAILED_PREFIX_MISMATCH');
   const next=J.copy(base.match),oldLength=next.simulationLog.length,t0=J.copy(engine.bridge.telemetry);
   Live.withRecordGroup(groupToken,next.gameRecord,()=>{for(const event of events){check(event.sequence===next.simulationLog.length&&event.sourceDigest===segment.digest,'SEGMENT_EVENT_SEQUENCE_OR_SOURCE');engine.record.recordEvent(next.gameRecord,J.copy(event),{professionalSource:source});next.simulationLog.push(J.copy(event));}});
   Object.assign(next,J.copy(L.frame(detailed)));next.simulationCursor=detailed.rng.cursor;
   const terminal=events.find(e=>e.type==='plateAppearance');if(terminal){engine.context.__segmentMatch=next;engine.context.__segmentTerminal=terminal;try{engine.run('recordHighSchoolMatchPlateAppearanceEvidence(__segmentMatch,__segmentTerminal.batterId,__segmentTerminal.result,__segmentTerminal.runsBattedIn)');}finally{delete engine.context.__segmentMatch;delete engine.context.__segmentTerminal;}}
   engine.bridge.syncRunner(next);check(J.equal(next.simulationLog.slice(0,oldLength),base.match.simulationLog),'SEGMENT_REWROTE_COMMITTED_LEDGER');check(J.equal(t0,engine.bridge.telemetry),'SEGMENT_APPEND_INVOKED_COMPRESSED_OR_RNG');
   require('../bip-runtime/live-record.cjs').certify(groupToken,next.gameRecord);validateResident(next,L.frame(group.after),group.after.rng.cursor);
   check(J.equal(next.gameRecord.professionalEvents,[...base.match.gameRecord.professionalEvents,...events]),'LIVE_DETAILED_RECORD_DELTA_MISMATCH');
   fault('segment-before-ledger-install');const staged=J.freeze({match:next,receipts:base.receipts}),token=Object.freeze({version:'verified-detailed-record-fork/0.5-A',inspect:()=>J.freeze(J.copy(staged.match))});detailedForks.set(token,{base,next:staged,groupToken,ready:false});return token;
  }
  function assertDetailedFork(token){const staged=detailedForks.get(token);check(staged,'FOREIGN_OR_CONSUMED_DETAILED_FORK');check(staged.base===live&&committedLive===live,'STALE_DETAILED_COMMITTED_FORK');require('../bip-runtime/live-transaction.cjs').readGroup(staged.groupToken);require('./integrity.cjs').resident();seam.verifyCurrent(request,compiled);fault('detailed-fork-before-install');staged.ready=true;return true;}
  function installDetailedFork(token){const staged=detailedForks.get(token);check(staged&&staged.ready&&staged.base===live&&committedLive===live,'DETAILED_FORK_INSTALL_NOT_PREPARED');detailedForks.delete(token);live=staged.next;committedLive=live;return true;}
  function discardDetailedFork(token){check(detailedForks.has(token),'FOREIGN_OR_CONSUMED_DETAILED_FORK');detailedForks.delete(token);return true;}
  function verifyCommitted(){assertCommitted();return J.freeze({status:'VERIFIED_COMMITTED_OWNER_STATE',sourceDigest:source.digest,eventSequence:live.match.simulationLog.length,cursor:live.match.simulationCursor});}
  let submitting=false;
  function submit(q){check(!submitting,'REENTRANT_NATIVE_COMMAND');submitting=true;try{return submitInternal(J.copy(q));}finally{submitting=false;}}

  // Tokens and the base pointer never cross a JSON/Snapshot boundary. Only this
  // owner can issue a fork, after create/restore/commit has completed validation.
  function forkCommand(q){check(!submitting&&!building,'REENTRANT_NATIVE_COMMAND');require('./integrity.cjs').resident();assertCommitted();submitting=true;
   const base=live,t=J.copy(engine.bridge.telemetry);let staged,after;
   try{staged=submitInternal(J.copy(q),true);after=J.copy(engine.bridge.telemetry);fault('fork-after-validation');}
   finally{Object.assign(engine.bridge.telemetry,t);submitting=false;}
   const token=Object.freeze({version:'committed-state-transaction-fork/0.4-E.1',inspect:()=>J.freeze(J.copy(staged.next.match)),receipts:()=>J.freeze(J.copy(staged.next.receipts)),receipt:()=>J.freeze(J.copy(staged.receipt))});
   forks.set(token,{base,next:staged.next,receipt:staged.receipt,telemetry:after,duplicate:staged.duplicate});return token;
  }
  function discardFork(token){check(forks.has(token),'FOREIGN_OR_CONSUMED_FORK');forks.delete(token);return true;}
  function installFork(token){check(!submitting&&!building,'REENTRANT_NATIVE_COMMAND');const staged=forks.get(token);check(staged,'FOREIGN_OR_CONSUMED_FORK');forks.delete(token);
   // Consume before checking/installing: a failed installation cannot reuse Native.
   check(staged.base===live&&committedLive===live,'STALE_COMMITTED_FORK');require('./integrity.cjs').resident();seam.verifyCurrent(request,compiled);fault('fork-before-install');
   if(!staged.duplicate){live=staged.next;committedLive=live;Object.assign(engine.bridge.telemetry,staged.telemetry);}return J.freeze(J.copy(staged.receipt));
  }
  runtime=Object.freeze({forkCommand,installFork,discardFork,forkDetailedGroup,assertDetailedFork,installDetailedFork,discardDetailedFork,verifyCommitted,appendDetailedGroup,snapshot:()=>{check(!submitting&&!building,'SNAPSHOT_REQUIRES_COMMITTED_COMMAND_BOUNDARY');const stream=validate(live.match);validateReceipts(live.match,live.receipts,stream);Snapshot.validateMatch(engine,{match:live.match,compiled,initializationDigest:key});return Snapshot.make(engine,{request,compiled,seed,match:live.match,receipts:live.receipts,profile:null});},inspect:()=>J.freeze(J.copy(live.match)),receipts:()=>J.freeze(J.copy(live.receipts)),expectedState:()=>J.freeze(expectation(live.match)),preflight:q=>preflightInternal(J.copy(q)),submit,
   verify:()=>{const stream=validate(live.match);validateReceipts(live.match,live.receipts,stream);return J.freeze({status:'PASS',paCount:stream.paCount,commands:Object.keys(live.receipts).length,cursor:stream.cursor,sourceDigest:source.digest,runtimePersistence:'RUNTIME_PERSISTENCE_NOT_VERIFIED'});},telemetry:()=>J.freeze(J.copy(engine.bridge.telemetry))});
  initDigest=key;return runtime;
 }
 function create(args){check(!args.saved,'RESTORE_PATH_REQUIRED');check(!building,'REENTRANT_NATIVE_INITIALIZATION');building=true;try{return createInternal(args);}finally{building=false;}}
 function restore({snapshot,worldSource,expectedScope}){check(!building,'REENTRANT_NATIVE_INITIALIZATION');check(runtime===null,'RESTORE_FACTORY_MUST_BE_EMPTY');building=true;try{const admitted=Snapshot.admit(snapshot,{engine,worldSource,expectedScope,foundationOwner:owner});const before=J.copy(engine.bridge.telemetry),result=createInternal({request:admitted.request,compiled:admitted.compiled,seed:admitted.seed,saved:admitted});check(J.equal(before,engine.bridge.telemetry),'RESTORE_CALLED_NATIVE_CALCULATION');return result;}finally{building=false;}}
 function acceptDetailed({detailed,command,worldSource,groupToken=null}){const H=require('./handoff.cjs'),boundary=H.admit(detailed,command,worldSource,{groupToken});if(runtime){check(runtime.inspect().detailedHandoff?.digest===boundary.digest,'HANDOFF_ONCE_ONLY_CONFLICT');return runtime;}check(!building,'REENTRANT_NATIVE_INITIALIZATION');building=true;try{const compiled=seam.compile(boundary.request);check(hash(compiled)===boundary.compiledDigest,'HANDOFF_COMPILED_SOURCE_DRIFT');return createInternal({request:boundary.request,compiled,seed:detailed.simulationSeed,handoff:boundary,groupToken});}finally{building=false;}}
 const factory=Object.freeze({acceptDetailed,create,restore,restoreTelemetry:()=>J.freeze(J.copy(engine.bridge.telemetry))});factories.set(owner,factory);return factory;
}
module.exports={createFactory};
