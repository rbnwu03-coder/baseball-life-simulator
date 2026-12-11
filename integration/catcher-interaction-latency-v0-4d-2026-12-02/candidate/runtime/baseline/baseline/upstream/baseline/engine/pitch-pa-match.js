// Formal count/runner adapter. New executions commit a detached match; saved
// receipts retain the original PA/pitch and never replace them with a new PA.
function captureHighSchoolFoulReceiver(match){
  const c=captureHighSchoolThirdStrikeActors(match).find(a=>a.position==='C'),r=JSON.parse(JSON.stringify(c.reception));
  r.capabilities.catching=Number.isFinite(r.capabilities.catching)?r.capabilities.catching:r.capabilities.fielding;return r;
}
function getHighSchoolCountEventRef(match,event){return event?.eventId||(event?[match.id,event.inning,event.half,event.sequence].join('|'):null);}
function getHighSchoolMatchPlayProgressIndex(match){return (match?.simulationLog||[]).filter(e=>!['pitchCountResolved','plateAppearanceInterrupted'].includes(e.type)&&!e.ruleOutSource).length;}
function lockHighSchoolCountPitchExecution(match,options){
  const pa=match.offensivePlateAppearanceState,pitch=pa?.pendingPitch;if(!pitch)throw Error('COUNT_EXECUTION_NEEDS_ORIGINAL_PITCH');
  for(const [key,value] of Object.entries(options))if(!['contactRoll','timingRoll','batToBallRoll','foulRoll','recognitionRoll'].includes(key)||!Number.isFinite(value)||value<0||value>=1)throw Error('COUNT_EXECUTION_INPUT');
  const source={version:PitchPALifecycle.VERSION,paIdentity:pa.paIdentity,pitchIdentity:pitch.pitchId,pitch:JSON.parse(JSON.stringify(pitch)),options:JSON.parse(JSON.stringify(options))};
  match.countPitchExecution={source,digest:PitchPALifecycle.hash(source),status:'pending'};return match.countPitchExecution;
}
function getHighSchoolLockedCountOptions(match){
  const e=match.countPitchExecution;if(e?.status!=='pending')return {};
  const pa=match.offensivePlateAppearanceState;
  if(e.digest!==PitchPALifecycle.hash(e.source)||e.source.paIdentity!==pa?.paIdentity||JSON.stringify(e.source.pitch)!==JSON.stringify(pa.pendingPitch))throw Error('COUNT_EXECUTION_SOURCE_CHANGED');return e.source.options;
}
function prepareHighSchoolCountBuntPitch(match,input){
  prepareHighSchoolOffensiveTacticalAction(match,{tacticalActionOverride:input.intent||'surpriseBunt'});
  const plan=ensureHighSchoolOffensiveBuntPATacticalPlan(match);if(!plan)throw Error('COUNT_BUNT_NOT_ADMITTED');
  match.offensiveBuntPAState=OffensiveBuntExecution.createPATacticalPlan({...JSON.parse(JSON.stringify(plan)),count:input.count});
  const commitment=OffensiveBuntExecution.createCurrentPitchTacticalCommitment(match.offensiveBuntPAState);
  const actualPitch=createHighSchoolBuntActualPitch(match,match.offensiveBuntPAState,{actualPitch:input.pitch});
  const source={version:PitchPALifecycle.VERSION,paIdentity:plan.identity,pitchIdentity:commitment.pitchIdentity,
    options:{actualPitch:{...actualPitch,pitchId:commitment.pitchIdentity},recognition:{correct:true,perceivedPitchClass:actualPitch.pitchLocationClass},rolls:JSON.parse(JSON.stringify(input.rolls))}};
  match.countBuntPitchInput={source,status:'pending',digest:PitchPALifecycle.hash(source)};return match.countBuntPitchInput;
}
function advanceHighSchoolCountBuntPitch(match){
  const p=match.countBuntPitchInput;if(p?.status!=='pending')return null;
  if(p.digest!==PitchPALifecycle.hash(p.source)||p.source.paIdentity!==match.offensiveBuntPAState?.identity)throw Error('COUNT_BUNT_SOURCE_CHANGED');
  const staged=JSON.parse(JSON.stringify(match)),result=resolveHighSchoolProductionBuntPitch(staged,p.source.options);
  staged.countBuntPitchInput.status='used';Object.assign(match,staged);return result.event;
}
function recordHighSchoolPALifecycle(match,row){
  const ledger=match.paLifecycleState||{version:PitchPALifecycle.VERSION,entries:[]};
  if(ledger.entries.some(e=>e.identity===row.identity))return;
  ledger.entries.push(JSON.parse(JSON.stringify(row)));ledger.digest=PitchPALifecycle.hash({version:ledger.version,entries:ledger.entries});match.paLifecycleState=ledger;
}
function prepareHighSchoolBuntThirdStrike(match,result){
  const r=result.resolution,c=result.countResult;if(c.endReason!=='strikeThree'||c.paResult!=='strikeout')return null;
  const pitcher=getCurrentHighSchoolMatchDefender(match,match.defenseTeam,'P'),identity=r.paTacticalPlan.identity;
  const event={pitchNumber:r.currentPitchTacticalCommitment.pitchNumber,pitch:{...JSON.parse(JSON.stringify(r.actualPitch)),
    pitchId:r.currentPitchTacticalCommitment.pitchIdentity,paIdentity:identity,pitcherId:pitcher.id},
    countBefore:c.countBefore,countAfter:c.countAfter,pitchResult:c.pitchResult,paResult:'strikeout',
    action:r.attemptDecision==='hold'?'take':'swing',contact:r.contactResult==='miss'?false:null,ballState:'live',
    originalBuntPitchIdentity:r.currentPitchTacticalCommitment.pitchIdentity};
  const state=OffensivePlateApproach.createPlateAppearanceState({paIdentity:identity,batterId:match.currentBatter,balls:c.countAfter.balls,strikes:3,
    pitchNumber:event.pitchNumber,pitchHistory:[event],completed:true,result:'strikeout',context:{pitcherId:pitcher.id,inning:match.inning,half:match.half,
      outs:match.outs,runners:match.runners.slice(),scores:{...match.scores},thirdStrikeCatcher:captureHighSchoolThirdStrikeCatcher(match),originalBuntPitchIdentity:event.pitch.pitchId}});
  match.ordinaryDefensivePlateAppearanceState=JSON.parse(JSON.stringify(state));
  const proof=resolveHighSchoolCapturedThirdStrikeReception(match,state);
  if(!proof.execution.caught){prepareHighSchoolThirdStrikeContinuation(match,state,null,'defensive');return {pending:true};}
  return {pending:false,proof};
}
function recordHighSchoolCountPitch(match,event,pa){
  if(!event)return null;
  const identity=event.pitch.pitchId+'|count';
  const old=match.simulationLog.find(e=>e.countIdentity===identity);if(old)return old;
  const row=recordHighSchoolMatchSimulationEvent(match,{type:'pitchCountResolved',presentationImportance:'attention',countIdentity:identity,
    paIdentity:pa.paIdentity,pitchIdentity:event.pitch.pitchId,batterId:pa.batterId,inning:match.inning,half:match.half,
    pitchEvent:JSON.parse(JSON.stringify(event)),countBefore:event.countBefore,countAfter:event.countAfter,
    ballState:event.ballState,contactType:event.contactType||null,closedDecision:JSON.parse(JSON.stringify(match.plateDecisionState.closedSituation)),assignment:formatHighSchoolPlateDecisionPitchResult(event)});
  recordHighSchoolPALifecycle(match,{identity,status:pa.completed?'completedPendingSettlement':'active',paIdentity:pa.paIdentity,pitchId:event.pitch.pitchId,eventRef:getHighSchoolCountEventRef(match,row),
    countBefore:event.countBefore,countAfter:event.countAfter});
  // The player has just observed this resolved pitch. Publish its immutable
  // source before presenting the next pitch; a new button must not outrun it.
  while(getHighSchoolPresentedEventCursor(match)<=row.sequence)advanceHighSchoolPresentationCursor(match);
  return row;
}
function prepareHighSchoolCountRunnerIntent(match,intent){
  const pa=match.offensivePlateAppearanceState,pitch=pa?.pendingPitch;if(!pitch||match.countRunnerIntent?.status==='pending')throw Error('COUNT_RUNNER_PENDING_SOURCE');
  const actors=captureHighSchoolThirdStrikeActors(match),runnerId=match.runners[Number(intent.fromBase)-1],r=getHighSchoolMatchSimulationEntity(match,runnerId);
  if(!r||runnerId===pa.batterId)throw Error('COUNT_RUNNER_NOT_ON_BASE');
  const plan=PitchPALifecycle.planRunner({source:{matchId:match.id,seed:match.simulationSeed,paIdentity:pa.paIdentity,pitch:JSON.parse(JSON.stringify(pitch)),
    inning:match.inning,half:match.half,batterId:pa.batterId,offenseTeam:match.offenseTeam,battingSlot:match.battingOrderIndex[match.offenseTeam]},
    before:{outs:match.outs,runners:match.runners.slice(),scores:{...match.scores}},actors:[...actors,{id:runnerId,position:'runner',speed:r.speed}],
    intent:{phase:intent.phase,fromBase:2,targetBase:3,lead:Number(intent.lead)||0,runnerId}});
  match.countRunnerIntent={version:PitchPALifecycle.VERSION,status:'pending',plan};return match.countRunnerIntent;
}
function interruptHighSchoolPlateAppearance(match,reason,eventRef){
  const pa=match.offensivePlateAppearanceState;if(!pa||pa.resultApplied||pa.completed)return false;
  const identity=pa.paIdentity+'|interrupted';
  recordHighSchoolPALifecycle(match,{identity,status:'interrupted',reason,eventRef,paIdentity:pa.paIdentity,batterId:pa.batterId,
    offenseTeam:match.offenseTeam,inning:match.inning,half:match.half,
    battingSlot:match.battingOrderIndex[match.offenseTeam],state:JSON.parse(JSON.stringify(pa)),cancelledPitchId:pa.pendingPitch?.pitchId||null});
  recordHighSchoolMatchSimulationEvent(match,{type:'plateAppearanceInterrupted',presentationImportance:'attention',paIdentity:pa.paIdentity,batterId:pa.batterId,
    inning:match.inning,half:match.half,countBefore:{balls:pa.balls,strikes:pa.strikes},countAfter:null,sourceEventRef:eventRef,
    assignment:'跑者形成第三出局；此打席未完成，打序不前進，下次進攻由同一打者以零壞零好重新開始。'});
  if(match.activeSituation){match.lastClosedSituationSummary=MatchSituationLifecycle.createClosedSituationSummary(MatchSituationLifecycle.abandonSituation(match.activeSituation,{reason}));}
  match.activeSituation=null;match.offensivePlateAppearanceState=null;match.plateDecisionState=null;
  if(match.pendingOffensiveOpportunity)match.pendingOffensiveOpportunity.status='interrupted';
  match.simulationPhase=match.momentIndex===0?'moment_1_resolved':'moment_3_resolved';match.currentDomain='flow';return true;
}
function resumeHighSchoolInterruptedPlateAppearance(match,batter){
  const entries=match.paLifecycleState?.entries||[];
  const source=entries.find(e=>e.status==='interrupted'&&e.batterId===batter?.id&&e.offenseTeam===match.offenseTeam
    &&e.inning<match.inning&&!entries.some(r=>r.identity===e.paIdentity+'|restarted'));
  if(!source)return false;
  if(batter.id!=='player'||match.battingOrderIndex[match.offenseTeam]!==source.battingSlot)throw Error('COUNT_RESTART_BATTER_MISMATCH');
  const choices=buildOffensiveDecisionChoices(match).filter(c=>isOffensiveDecisionChoiceLegal(c,match));
  const classification=classifyHighSchoolOffensiveOpportunity(match,choices);
  const density=evaluateHighSchoolOffensiveDecisionDensity(match,classification);
  // A legally interrupted detailed PA must re-enter the detailed owner even when
  // ordinary decision density would compress this turn. No PA is added here.
  prepareHighSchoolMeaningfulOffensiveMomentFromSimulation(match,classification,density,{resumePhase:match.simulationPhase});
  recordHighSchoolPALifecycle(match,{identity:source.paIdentity+'|restarted',status:'restarted',paIdentity:source.paIdentity,
    batterId:batter.id,inning:match.inning,half:match.half,nextMomentId:match.currentMomentId,count:{balls:0,strikes:0}});
  return true;
}
function settleHighSchoolCountRunnerIntent(match,phase,event){
  const state=match.countRunnerIntent;if(state?.status!=='pending'||state.plan.intent.phase!==phase)return null;
  const plan=state.plan,pa=match.offensivePlateAppearanceState;
  if(plan.source.matchId!==match.id||plan.source.seed!==match.simulationSeed||plan.source.inning!==match.inning||plan.source.half!==match.half
    ||pa?.paIdentity!==plan.source.paIdentity||(event?.pitch?.pitchId||pa.pendingPitch?.pitchId)!==plan.source.pitch.pitchId)throw Error('COUNT_RUNNER_STALE_SOURCE');
  if(event?.ballState==='dead'||match.outs>=3){state.status='cancelled';state.reason=event?.ballState==='dead'?'deadBall':'halfEnded';return null;}
  if(event?.pitchResult==='ballInPlay'){state.status='cancelled';state.reason='originalBallInPlayOwner';return null;}
  if(match.runners[1]!==plan.intent.runnerId)throw Error('COUNT_RUNNER_STALE_RUNNER');
  const completedPA=match.simulationLog.find(e=>e.type==='plateAppearance'&&e.paIdentity===pa.paIdentity);
  const caughtProof=completedPA?.thirdStrikeCatch;
  if(event?.paResult==='strikeout'&&!caughtProof?.execution.caught){state.status='cancelled';state.reason='G2AlreadyOwnsRunners';return null;}
  const recordedReception=caughtProof?{kind:'recordedThirdStrike',paEventRef:getHighSchoolCountEventRef(match,completedPA),proof:JSON.parse(JSON.stringify(caughtProof))}:undefined;
  const result=PitchPALifecycle.runner(plan,recordedReception),before={outs:match.outs,runners:match.runners.slice(),scores:{...match.scores}};
  if(phase==='beforePitch'&&(before.outs!==2||!result.out))throw Error('COUNT_PICKOFF_RETURN_OWNER_REQUIRED');
  let runners=before.runners.slice();runners[1]=null;if(!result.out)runners[(phase==='beforePitch'?2:3)-1]=plan.intent.runnerId;
  const third=resolveHighSchoolThirdOutIntegrity({outsBefore:before.outs,outsCreated:result.out?1:0,runnersBefore:before.runners,proposedRunnersAfter:runners,
    orderedRetirements:result.retirements,scoringRunnerIds:[],scoringAttempts:[],batterId:pa.batterId});
  match.outs=third.outsAfter;match.runners=third.basesAfter.slice();if(third.halfInningEnded)match.pendingHalfInningTermination=JSON.parse(JSON.stringify(third));
  syncHighSchoolMatchPlayerRunnerLocation(match);
  const after={outs:match.outs,runners:match.runners.slice(),scores:{...match.scores}},completed=pa.resultApplied===true;
  const runnerEvent=recordHighSchoolMatchSimulationEvent(match,{type:result.out?(phase==='afterPitch'?'caughtStealing':'runnerOut'):(phase==='afterPitch'?'stolenBase':'runnerReturn'),presentationImportance:'attention',
    runnerId:plan.intent.runnerId,paIdentity:pa.paIdentity,pitchIdentity:plan.source.pitch.pitchId,inning:match.inning,half:match.half,
    offenseTeam:match.offenseTeam,before,after,thirdOutResolution:third,runnerExecution:result,
    PACompletedBeforeRunner:completed,completedPARef:completed?getHighSchoolCountEventRef(match,match.simulationLog.find(e=>e.type==='plateAppearance'&&e.paIdentity===pa.paIdentity)):null,
    assignment:result.out?'守方傳接與觸殺先於跑者到壘，跑者出局。':'跑者先於觸殺到壘，安全到達。'});
  const defensive=recordHighSchoolMatchSimulationEvent(match,{type:'defensivePlay',presentationImportance:'hidden',
    physicalIdentity:plan.source.pitch.pitchId,inning:match.inning,half:match.half,offenseTeam:match.offenseTeam,before,after,
    actionFacts:result.actionFacts,defensiveAttribution:result.defensiveAttribution,countRunnerIdentity:result.identity});
  state.status='committed';state.receipt={...result,before,after,thirdOutResolution:third,runnerEventRef:getHighSchoolCountEventRef(match,runnerEvent),defensiveEventRef:getHighSchoolCountEventRef(match,defensive),
    PACompletedBeforeRunner:completed,completedPARef:runnerEvent.completedPARef};state.receipt.digest=PitchPALifecycle.hash(state.receipt);
  recordHighSchoolPALifecycle(match,{identity:result.identity,status:'runnerCommitted',eventRef:getHighSchoolCountEventRef(match,runnerEvent),paIdentity:pa.paIdentity,PACompletedBeforeRunner:completed});
  if(match.outs===3&&!completed)interruptHighSchoolPlateAppearance(match,'runnerThirdOut',getHighSchoolCountEventRef(match,runnerEvent));
  return runnerEvent;
}
function closeHighSchoolCountHalf(match){
  if(match.outs<3)return;
  const pa=match.offensivePlateAppearanceState;
  if(pa&&!pa.completed&&!pa.resultApplied)interruptHighSchoolPlateAppearance(match,'halfInningEnd',match.simulationLog.at(-1)?.eventId||null);
  for(const key of ['offensivePlateAppearanceState','ordinaryDefensivePlateAppearanceState','offensiveBuntPAState']){
    const s=match[key],identity=s&&(s.paIdentity||s.identity),completed=s&&(s.resultApplied||match.simulationLog.some(e=>e.type==='plateAppearance'&&(e.paIdentity===identity||e.buntPAIdentity===identity)));
    if(s)recordHighSchoolPALifecycle(match,{identity:identity+'|closed',status:'closed',state:JSON.parse(JSON.stringify(s)),completed:!!completed,inning:match.inning,half:match.half});match[key]=null;
  }
  for(const key of ['plateDecisionState','offensiveTacticalActionState','thirdStrikeDefensivePitchState','thirdStrikeReceptionState','thirdStrikeContinuationState','buntBallInPlayState'])match[key]=null;
  if(match.countRunnerIntent?.status==='pending'){match.countRunnerIntent.status='cancelled';match.countRunnerIntent.reason='halfEnded';}
}
function validateHighSchoolCountLifecycle(match){
  const l=match.paLifecycleState;if(l&&(l.version!==PitchPALifecycle.VERSION||l.digest!==PitchPALifecycle.hash({version:l.version,entries:l.entries})||new Set(l.entries.map(e=>e.identity)).size!==l.entries.length))throw Error('COUNT_LIFECYCLE_CORRUPT');
  const execution=match.countPitchExecution;if(execution&&execution.digest!==PitchPALifecycle.hash(execution.source))throw Error('COUNT_EXECUTION_CORRUPT');
  const bunt=match.countBuntPitchInput;if(bunt&&bunt.digest!==PitchPALifecycle.hash(bunt.source))throw Error('COUNT_BUNT_INPUT_CORRUPT');
  for(const e of match.simulationLog||[])if(e.type==='pitchCountResolved'&&e.pitchEvent?.foulContact)PitchPALifecycle.validateFoul(e.pitchEvent.foulContact);
  for(const e of match.simulationLog||[])if(e.type==='buntPitchResolved'&&e.buntResolution&&e.countResult){
    const c=OffensiveBuntCountRules.resolveBuntPitchCount({count:e.countBefore,actualPitch:e.buntResolution.actualPitch,buntResolution:e.buntResolution});
    if(JSON.stringify(c)!==JSON.stringify(e.countResult)||JSON.stringify(e.countAfter)!==JSON.stringify(c.countAfter)||e.pitchResult!==c.pitchResult)throw Error('BUNT_COUNT_SOURCE_CHANGED');
  }
  for(const e of match.simulationLog||[])if(e.type==='plateAppearance'&&e.thirdStrikeCatch?.tipReceipt){
    const tip=e.thirdStrikeCatch.tipReceipt,original=match.simulationLog.find(p=>p.type==='pitchCountResolved'&&p.pitchIdentity===tip.pitchId)?.pitchEvent.foulContact;
    if(!original||JSON.stringify(original)!==JSON.stringify(tip))throw Error('FOUL_TIP_SOURCE_CHANGED');
  }
  const state=match.countRunnerIntent;if(!state)return;
  const p=state.plan;if(p.source.matchId!==match.id||p.source.seed!==match.simulationSeed)throw Error('COUNT_RUNNER_OTHER_GAME');
  const r=state.receipt,actual=r?PitchPALifecycle.runner(p,r.receptionSource):null;
  if(r){const plain=JSON.parse(JSON.stringify(r));delete plain.digest;
    if(r.digest!==PitchPALifecycle.hash(plain)||JSON.stringify(r.actionFacts)!==JSON.stringify(actual.actionFacts)||r.out!==actual.out
      ||JSON.stringify(r.timing)!==JSON.stringify(actual.timing)||JSON.stringify(r.receptionSource)!==JSON.stringify(actual.receptionSource)
      ||r.after.outs!==Math.min(3,r.before.outs+(r.out?1:0))||JSON.stringify(r.before.scores)!==JSON.stringify(r.after.scores)
      ||![r.runnerEventRef,r.defensiveEventRef].every(id=>match.gameRecord.eventRefs.filter(e=>e.eventId===id).length===1))throw Error('COUNT_RUNNER_CORRUPT_RECEIPT');}
}
