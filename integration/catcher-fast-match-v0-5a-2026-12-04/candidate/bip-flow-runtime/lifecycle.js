'use strict';
// Chronological admission of observed native facts, never a result/runner resolver.
const Native=require('../runtime/baseline/baseline/upstream/baseline/engine/native-match-state.js');
const NativeEnding=require('../runtime/baseline/baseline/upstream/baseline/engine/match-ending-foundation.js');
module.exports=function createLifecycle(P){const {J,check,shape,binding,id,hash}=P,copy=J.copy,equal=J.equal;
 const FIELDS=['inning','half','offenseTeam','defenseTeam','outs','runners','scores','lineScore','battingOrderIndex','currentBatter'];
 function frame(m){return Object.fromEntries(FIELDS.map(k=>[k,copy(m[k])]));}
 function initial(s){const rosters=P.rosters(s);return frame({...Native.opening(),...Native.frame(s.initializationPolicy.seed,rosters,9)});}
 const sides=f=>({offense:f.half==='上'?'away':'home',defense:f.half==='上'?'home':'away'});
 function batter(s,f){return s.teams[f.offenseTeam].lineup[f.battingOrderIndex[f.offenseTeam]].actorId;}
 function validateFrame(s,f){shape(f,FIELDS,'NATIVE_FRAME_FIELDS_REQUIRED');const side=sides(f);
  check(Number.isSafeInteger(f.inning)&&f.inning>=1&&f.inning<=9&&['上','下'].includes(f.half)&&f.offenseTeam===side.offense&&f.defenseTeam===side.defense,'PROFESSIONAL_CONTINUITY_SCOPE_INVALID');
  check(Number.isInteger(f.outs)&&f.outs>=0&&f.outs<=3&&Array.isArray(f.runners)&&f.runners.length===3&&new Set(f.runners.filter(Boolean)).size===f.runners.filter(Boolean).length,'INVALID_NATIVE_OUTS_OR_RUNNERS');
  for(const r of f.runners)if(r)check(binding(s,r).clubId===s.teams[f.offenseTeam].clubId,'RUNNER_CLUB_MISMATCH');
  shape(f.scores,['home','away'],'SCORES_REQUIRED');shape(f.battingOrderIndex,['home','away'],'BATTING_ORDER_REQUIRED');shape(f.lineScore,['home','away'],'LINE_SCORE_REQUIRED');
  for(const side of ['home','away']){check(Number.isSafeInteger(f.scores[side])&&f.scores[side]>=0&&Number.isInteger(f.battingOrderIndex[side])&&f.battingOrderIndex[side]>=0&&f.battingOrderIndex[side]<9,'SCORE_OR_ORDER_INVALID');
   check(Array.isArray(f.lineScore[side])&&f.lineScore[side].length<=f.inning&&f.lineScore[side].every(n=>n===null||Number.isSafeInteger(n)&&n>=0)&&f.lineScore[side].reduce((a,n)=>a+(n||0),0)===f.scores[side],'LINE_SCORE_TOTAL_MISMATCH');}
  check(f.currentBatter===batter(s,f),'NATIVE_CURRENT_BATTER_ORDER_MISMATCH');return true;
 }
 function assignment(s,f){const defense=s.teams[f.defenseTeam];return {batter:batter(s,f),pitcher:defense.lineup.find(a=>a.position==='P').actorId,catcher:defense.lineup.find(a=>a.position==='C').actorId};}
 function ending(s,f,cursor,events){return NativeEnding.assess({...copy(f),id:s.matchId,regulationInnings:9,rules:copy(s.rules),ruleSetId:s.ruleSetId,matchContext:{matchOrigin:'professionalSeason'},simulationSeed:s.initializationPolicy.seed,simulationCursor:cursor,simulationLog:events},{canResumeSimulation(){throw Error('UNSUPPORTED_PENDING_ENDING_STATE');},getEventRef:(m,e)=>e.eventId});}
 function validateEvent(s,e){const segment=P.segmentForEvent?.(s,e);if(segment){check(e.sourceDigest===segment.digest&&Number.isSafeInteger(e.sequence)&&e.sequence>=segment.segmentAdmission.startEventSequence&&e.eventId===s.matchId+'|detailed|'+e.sequence,'SEGMENT_EVENT_ID_OR_SOURCE');return true;}const p=e.professional;check(p?.version===P.EVENT&&p.sourceDigest===s.digest&&p.matchId===s.matchId&&equal(p.scope,s.scope),'PROFESSIONAL_EVENT_SOURCE_REQUIRED');
  check(['matchEntry','run','plateAppearance','halfInningEnd','sideChange','walkOff','gameEnd'].includes(e.type),'PROFESSIONAL_EVENT_TYPE_NOT_ADMITTED');
  check(Number.isInteger(e.sequence)&&e.sequence>=0&&e.eventId===[s.matchId,e.inning,e.half,e.sequence].join('|'),'PROFESSIONAL_EVENT_REFERENCE_INVALID');
  validateFrame(s,p.commandBefore);validateFrame(s,p.observed);const f=e.type==='sideChange'?p.observed:p.commandBefore,roles=assignment(s,f);
  check(e.inning===f.inning&&e.half===(e.type==='gameEnd'?'終':f.half)&&id(p.commandId)&&/^[0-9a-f]{64}$/.test(p.payloadDigest)&&p.offenseClubId===s.teams[f.offenseTeam].clubId&&p.defenseClubId===s.teams[f.defenseTeam].clubId,'EVENT_ASSIGNMENT_SCOPE_INVALID');
  for(const [role,actor] of Object.entries(roles))check(equal(p.participants?.[role],binding(s,actor)),'PROFESSIONAL_EVENT_ACTOR_MISMATCH');
  for(const [key,role] of [['batterId','batter'],['pitcherId','pitcher'],['catcherId','catcher']])if(e[key])check(e[key]===roles[role],'NATIVE_EVENT_ACTOR_REFERENCE_MISMATCH');
  if(e.runnerId){check(binding(s,e.runnerId).clubId===s.teams[f.offenseTeam].clubId&&equal(p.participants.runner,binding(s,e.runnerId)),'PROFESSIONAL_RUNNER_ID_MISMATCH');}
  const rng=p.rng;check(rng?.seed===s.initializationPolicy.seed&&Number.isSafeInteger(rng.cursorBefore)&&rng.cursorBefore>=0&&Number.isSafeInteger(rng.cursorAfter)&&rng.cursorAfter>=rng.cursorBefore&&Array.isArray(rng.draws),'PROFESSIONAL_EVENT_RNG_INVALID');
  const pa=p.commandType==='advanceCompressedPlateAppearance';check(rng.cursorAfter===rng.cursorBefore+(pa?1:0)&&rng.draws.length===(pa?1:0),'COMMAND_RNG_DELTA_INVALID');
  if(pa){const d=rng.draws[0];check(d.seed===rng.seed&&d.cursorBefore===rng.cursorBefore&&d.cursorAfter===rng.cursorAfter&&Number.isFinite(d.sample)&&d.sample>=0&&d.sample<1,'NATIVE_RNG_TRACE_INVALID');}
  if(e.type==='plateAppearance'){
   P.AI.assertCompressedPlateAppearanceOutcomeIntegrity({result:e.result,authority:e.outcomeAuthority,resolutionMode:e.resolutionMode,trace:e.compressedOutcomeTrace});
   check(e.compressedOutcomeTrace.sample===rng.draws[0].sample,'NATIVE_PA_SAMPLE_MISMATCH');
   const t=e.thirdOutResolution;check(t&&t.settlementReady&&t.outsBefore===e.before.outs&&t.outsAfter===e.after.outs&&equal(t.basesBefore,e.before.runners)&&equal(t.basesAfter,e.after.runners)&&equal(t.legalScoringRunnerIds,e.scoringRunnerIds),'NATIVE_OUT_SETTLEMENT_MISMATCH');
   check(e.after.outs-e.before.outs>=0&&e.after.outs-e.before.outs<=1,'COMPRESSED_MULTI_OUT_SOURCE_NOT_AVAILABLE');
  }
  if(e.type==='sideChange')check(equal(e.countBefore,{balls:null,strikes:null}),'COMPRESSED_COUNT_MUST_REMAIN_UNMODELED');return true;
 }
 function fold(s,events,{complete=true}={}){
  let state=initial(s),cursor=0,paCount=0,group=null,runIds=[],lastHalfEnd=null,lastPA=null,completed=false,legalEnding=null;const commands=new Map(),closed=new Set(),timeline=[];const boundary=P.boundaryForEvents(s,events);const prefixLength=boundary?.prefixLength||0;if(boundary){state=copy(boundary.frameAfter);cursor=boundary.rngAfter.cursor;paCount=1;for(const e of events.slice(0,prefixLength))timeline.push({eventId:e.eventId,type:e.type,commandId:e.commandId,nativeAtAppend:null,afterCompletedCommand:e.type==='plateAppearance'?copy(state):null,cursor:e.rngAfter.cursor});}
  for(const row of events.slice(0,prefixLength))closed.add(row.commandId);
  const runtimeByPitcher=new Map(boundary?[[boundary.detailedMatch.professionalSource.psychologicalSource.binding.actorId,copy(boundary.detailedMatch.pitcherRuntimeState)]]:[]);
  function close(){if(!group)return;check(group.terminal,'INCOMPLETE_NATIVE_COMMAND_EVENT_GROUP');closed.add(group.id);commands.set(group.id,copy(group));group=null;}
  for(let eventIndex=prefixLength;eventIndex<events.length;eventIndex++){const e=events[eventIndex];check(!completed,'EVENT_AFTER_GAME_COMPLETION');
   const segment=P.segmentForEvent?.(s,e);
   if(segment){
    close();const a=segment.segmentAdmission;check(e.type==='detailedPAOpened'&&a.startEventSequence===eventIndex&&a.prefixDigest===hash(events.slice(0,eventIndex))&&equal(a.frame,state)&&equal(a.rng,{seed:s.initializationPolicy.seed,cursor})&&a.priorPACount===paCount,'SEGMENT_PENDING_BOUNDARY_MISMATCH');
    check(equal(a.runtimeBefore,runtimeByPitcher.get(a.participants.pitcher.actorId)),'SEGMENT_PREVIOUS_RUNTIME_PROVENANCE_MISMATCH');
    let end=eventIndex;while(end<events.length&&events[end].sourceDigest===segment.digest)end++;
    const rows=events.slice(eventIndex,end),C=require('../bip-runtime/contract.cjs'),producer=require('../bip-runtime/producer.cjs').createProducer(),seen=new Map();
    for(let index=0;index<rows.length;index++){const row=rows[index];check(row.sequence===timeline.length,'SEGMENT_GLOBAL_EVENT_SEQUENCE');const old=seen.get(row.commandId);check(!closed.has(row.commandId)&&(!old||old===row.payloadDigest),'SEGMENT_COMMAND_ID_CONFLICT');seen.set(row.commandId,row.payloadDigest);const d=C.fold(segment,rows.slice(0,index+1),producer,{allowPendingTerminal:true});timeline.push({eventId:row.eventId,type:row.type,commandId:row.commandId,nativeAtAppend:frame(d),afterCompletedCommand:frame(d),cursor:d.rng.cursor});}
    const d=C.fold(segment,rows,producer,{allowPendingTerminal:!complete});state=frame(d);cursor=d.rng.cursor;
    if(d.offensivePlateAppearanceState.resultApplied){paCount++;lastPA=rows.find(row=>row.type==='plateAppearance');runtimeByPitcher.set(a.participants.pitcher.actorId,copy(d.pitcherRuntimeState));}
    else check(end===events.length,'COMPRESSED_CANNOT_SKIP_OPEN_DETAILED_SEGMENT');
    for(const id of seen.keys())closed.add(id);eventIndex=end-1;continue;
   }
  validateEvent(s,e);check(e.sequence===timeline.length,'EVENT_SEQUENCE_MISMATCH');const p=e.professional;
   if(group?.id!==p.commandId){close();check(!closed.has(p.commandId),'NONCONTIGUOUS_COMMAND_EVENTS');check(equal(p.commandBefore,state),'COMMAND_BEFORE_HISTORY_MISMATCH');check(p.rng.cursorBefore===cursor,'RNG_CURSOR_CHAIN_MISMATCH');
    group={id:p.commandId,type:p.commandType,payloadDigest:p.payloadDigest,before:copy(state),cursorBefore:cursor,rng:copy(p.rng),terminal:false,eventIds:[],runs:[]};runIds=[];
   }else check(!group.terminal&&p.commandType===group.type&&p.payloadDigest===group.payloadDigest&&equal(p.commandBefore,group.before)&&equal(p.rng,group.rng),'COMMAND_EVENT_GROUP_CONFLICT');
   group.eventIds.push(e.eventId);const observed=p.observed;
   if(e.type==='matchEntry'){check(e.sequence===0&&p.commandType==='initialize'&&equal(observed,state)&&p.rng.cursorAfter===0,'INVALID_NATIVE_MATCH_ENTRY');group.terminal=true;}
   else if(e.type==='run'){
    check(state.outs<3&&e.team===state.offenseTeam&&!runIds.includes(e.runnerId)&&p.commandType==='advanceCompressedPlateAppearance','INVALID_NATIVE_RUN_EVENT');
    runIds.push(e.runnerId);const scores=copy(state.scores);scores[state.offenseTeam]++;check(equal(e.scores,scores),'RUN_SCORE_HISTORY_MISMATCH');state.scores=scores;
    if(group.runObserved)check(equal(group.runObserved,observed),'RUN_NATIVE_SNAPSHOT_MISMATCH');else group.runObserved=copy(observed);group.runs.push(copy(e));
    const line=state.lineScore[state.offenseTeam];while(line.length<state.inning)line.push(null);line[state.inning-1]=(line[state.inning-1]||0)+1;
    // Native queues all runs after runner/out settlement: observed may already include all runs of this PA.
    check(observed.scores[state.offenseTeam]>=scores[state.offenseTeam],'RUN_OBSERVED_SCORE_MISMATCH');
   }else if(e.type==='plateAppearance'){
    check(p.commandType==='advanceCompressedPlateAppearance'&&group.before.outs<3&&equal(e.before,{outs:group.before.outs,runners:group.before.runners,scores:group.before.scores}),'PA_BEFORE_HISTORY_MISMATCH');
    check(e.batterId===batter(s,group.before)&&e.offenseTeam===state.offenseTeam&&e.compressedOutcomeTrace.identity===`${s.matchId}|pa-${paCount}|${e.batterId}|${e.pitcherId}`,'PA_ORDER_OR_TRACE_MISMATCH');
    check(equal(e.scoringRunnerIds,runIds)&&e.runsBattedIn===runIds.length&&equal(e.after.scores,state.scores),'PA_RUN_EVENT_LEDGER_MISMATCH');
    if(group.runObserved)check(equal(group.runObserved,observed)&&group.runs.every(r=>r.source===e.result&&r.outs===e.after.outs),'RUN_PA_NATIVE_SOURCE_MISMATCH');
    check(equal(observed,{...group.before,outs:e.after.outs,runners:e.after.runners,scores:state.scores,lineScore:state.lineScore}),'PA_OBSERVED_NATIVE_FACT_MISMATCH');
    state=copy(observed);const side=state.offenseTeam,index=(state.battingOrderIndex[side]+1)%9;state.battingOrderIndex[side]=index;state.currentBatter=s.teams[side].lineup[index].actorId;
    check(e.currentBatterAfter===state.currentBatter,'PA_NEXT_BATTER_MISMATCH');cursor=p.rng.cursorAfter;paCount++;lastPA=e;group.terminal=true;
    if(state.inning===9&&state.half==='下'&&state.scores.home>state.scores.away){const end=ending(s,state,cursor,events.slice(0,e.sequence+1));check(end?.reason==='walkOff','NATIVE_WALK_OFF_SOURCE_REQUIRED');group.terminal=false;group.awaitEnding=end;}
   }else if(e.type==='halfInningEnd'){
    check(p.commandType==='advanceHalfInning'&&state.outs===3&&!runIds.length&&e.outs===3&&e.offenseTeam===state.offenseTeam&&equal(e.scores,state.scores),'HALF_END_WITHOUT_NATIVE_THIRD_OUT');
    const terminal=lastPA?.thirdOutResolution;check(lastPA?.inning===state.inning&&lastPA?.half===state.half&&terminal?.halfInningEnded&&e.thirdOutType===terminal.thirdOutType&&e.scoringAllowed===terminal.scoringAllowed&&equal(e.basesBefore,terminal.basesBefore)&&e.halfInningTransition==='completed','HALF_END_NATIVE_RETIREMENT_SOURCE_MISMATCH');
    const protagonist=s.actorBindings.find(b=>b.personId===s.protagonistPersonId).actorId;check(e.playerStranded===terminal.strandedRunnerIds.includes(protagonist),'PROFESSIONAL_STRANDED_PERSON_MISMATCH');
    const line=state.lineScore[state.offenseTeam];while(line.length<state.inning)line.push(null);line[state.inning-1]=line[state.inning-1]||0;
    if(state.inning===9&&state.half==='上'&&state.scores.home>state.scores.away){while(state.lineScore.home.length<9)state.lineScore.home.push(null);}
    check(e.runsScored===line[state.inning-1]&&equal(observed,state)&&equal(e.basesAfter,[null,null,null]),'HALF_END_LINE_SCORE_MISMATCH');lastHalfEnd=e;
   }else if(e.type==='sideChange'){
    check(p.commandType==='advanceHalfInning'&&lastHalfEnd?.sequence===e.sequence-1&&state.outs===3&&p.rng.cursorAfter===cursor,'SIDE_CHANGE_WITHOUT_HALF_END');
    const half=state.half==='上'?'下':'上',inning=state.inning+(half==='上'?1:0),offense=half==='上'?'away':'home';
    const expected={...state,inning,half,offenseTeam:offense,defenseTeam:offense==='home'?'away':'home',outs:0,runners:[null,null,null],currentBatter:s.teams[offense].lineup[state.battingOrderIndex[offense]].actorId};
    check(equal(observed,expected)&&e.offenseTeam===offense&&e.outs===0&&equal(e.scores,state.scores)&&e.nextBatterId===expected.currentBatter,'NATIVE_SIDE_CHANGE_MISMATCH');state=copy(observed);lastHalfEnd=null;group.terminal=true;
   }else if(e.type==='walkOff'){
    const end=ending(s,state,cursor,events.slice(0,e.sequence));check(group.awaitEnding&&end?.reason==='walkOff'&&equal(e.gameEnding,end)&&equal(p.ending,end)&&equal(e.scores,state.scores)&&equal(observed,state),'NATIVE_WALK_OFF_EVIDENCE_INVALID');
   }else if(e.type==='gameEnd'){
    const end=ending(s,state,cursor,events.slice(0,e.sequence));check(end&&equal(p.ending,end)&&e.gameEndingIdentity===end.identity&&e.reason===end.reason&&e.winner===end.winner&&equal(e.scores,state.scores)&&equal(observed,state),'NATIVE_GAME_END_EVIDENCE_INVALID');
    if(end.reason==='walkOff')check(events[e.sequence-1]?.type==='walkOff'&&group.awaitEnding,'WALK_OFF_ORDER_INVALID');else check(lastHalfEnd?.sequence===e.sequence-1&&state.outs===3,'GAME_END_HALF_SOURCE_REQUIRED');
    legalEnding=end;completed=true;group.terminal=true;
   }
   timeline.push({eventId:e.eventId,type:e.type,commandId:p.commandId,nativeAtAppend:copy(observed),afterCompletedCommand:group.terminal?copy(state):null,cursor:p.rng.cursorAfter});
  }
  if(complete)close();else if(group?.terminal)close();
  let blocker=null;if(!completed&&state.inning===9&&state.half==='下'&&state.outs===3&&state.scores.home===state.scores.away){try{ending(s,state,cursor,events);}catch(error){check(error.code==='EXTRA_OR_TIE_POLICY_UNRESOLVED','UNEXPECTED_ENDING_REJECTION');blocker=error.code;}}
  return {frame:state,cursor,paCount,completed,ending:legalEnding,blocker,commands:[...commands.values()],pendingCommand:group,timeline};
 }
 return Object.freeze({frame,initial,validateFrame,assignment,validateEvent,fold,ending});
};
