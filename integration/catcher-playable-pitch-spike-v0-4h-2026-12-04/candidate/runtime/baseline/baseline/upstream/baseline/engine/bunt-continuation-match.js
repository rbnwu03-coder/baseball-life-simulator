// Production adapter. All sampling, execution and ledger writes are detached
// transactions; the original OffensiveBuntExecution truth remains authoritative.
function getHighSchoolBuntContinuationInput(match) {
  const plan=match.offensiveBuntPAState, handoff=match.buntBallInPlayState;
  const truth=getHighSchoolCompletedBuntPhysicalTruth(match);
  if (!plan || !handoff || !truth) throw Error('BUNT_CONTINUATION_MISSING_SOURCE');
  const pitchIdentity=truth.currentPitchTacticalCommitment?.pitchIdentity;
  const pitches=(match.simulationLog||[]).filter(e=>e.type==='buntPitchResolved' && e.buntPAIdentity===plan.identity && e.buntPitchIdentity===pitchIdentity);
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  if (plan.identity!==createHighSchoolOffensiveTacticalIdentity(match) || handoff.identity!==plan.identity+'|defensive-handoff'
    || plan.paResult!=='ballInPlayPendingDefense' || pitches.length!==1
    || pitches[0].batterId!==match.currentBatter || pitches[0].inning!==match.inning || pitches[0].half!==match.half
    || !same(pitches[0].runners,match.runners) || !same(pitches[0].scores,match.scores) || pitches[0].outs!==match.outs
    || getHighSchoolMatchLineupBatter(match,match.offenseTeam)?.id!==match.currentBatter
    || !same(handoff.forceChain?.sourceBaseState,match.runners)) throw Error('BUNT_CONTINUATION_STALE_SOURCE');
  const roster=match.rosters[match.defenseTeam];TeamRosterFoundation.assertActiveDefense(roster);
  const names={P:'投手',C:'捕手','1B':'一壘手','2B':'二壘手','3B':'三壘手',SS:'游擊手',LF:'左外野手',CF:'中外野手',RF:'右外野手'};
  const actors=Object.keys(names).map(position=>{
    const actor=TeamRosterFoundation.getCurrentDefender(roster,position);
    if(!actor || (actor.id==='player' && !match.playerEntryCompleted)) throw Error('BUNT_CONTINUATION_INACTIVE_ACTOR');
    const subject=actor.id==='player'?player:actor;
    return {id:actor.id,position,speed:Number(actor.speed)||5,
      capabilitySource:actor.id==='player'?'player.baseballSkills+traits':actor.source,
      capabilities:getDefensiveSimulationCapability(subject,names[position],match)};
  });
  const before={inning:match.inning,half:match.half,outs:match.outs,scores:{...match.scores},runners:match.runners.slice(),
    batterId:match.currentBatter,battingSlot:match.battingOrderIndex[match.offenseTeam]};
  const runners=[before.batterId,...before.runners.filter(Boolean)].map(id=>({id,speed:Number(getHighSchoolMatchSimulationEntity(match,id)?.speed)||5}));
  return {source:{matchId:match.id,matchSeed:match.simulationSeed,
    opportunityDecisionId:match.gameExposureState?.opportunitySnapshot?.decisionId||null,
    offenseTeamId:match.gameRecord[match.offenseTeam+'TeamId'],defenseTeamId:match.gameRecord[match.defenseTeam+'TeamId'],
    paIdentity:plan.identity,pitchIdentity,handoffIdentity:handoff.identity,physicalTruth:truth},before,actors,runners,rngCursor:match.simulationCursor};
}

function getHighSchoolBuntContinuationReceipt(match) {
  const h=match?.buntBallInPlayState;if(!h)return null;
  const identity=h.identity+'|continuation', receipt=h.continuationReceipt;
  const events=(match.simulationLog||[]).filter(e=>e.buntSettlementIdentity===identity);
  if(!receipt && !events.length)return null;
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const pa=events.filter(e=>e.type==='plateAppearance'), defense=events.filter(e=>e.type==='defensivePlay');
  const copy=receipt && JSON.parse(JSON.stringify(receipt));if(copy)delete copy.digest;
  const realized=h.realization && JSON.parse(JSON.stringify(h.realization));if(realized)delete realized.digest;
  if(!receipt || receipt.version!==BuntContinuationRealization.VERSION || receipt.status!=='committed'
    || receipt.digest!==BuntContinuationRealization.hash(copy) || receipt.identity!==identity || pa.length!==1 || defense.length!==1
    || !same(receipt.source.physicalTruth,getHighSchoolCompletedBuntPhysicalTruth(match))
    || receipt.source.paIdentity!==match.offensiveBuntPAState?.identity || receipt.source.matchId!==match.id
    || receipt.source.matchSeed!==match.simulationSeed
    || receipt.realizationDigest!==h.realization?.digest
    || !same(receipt.realization,h.realization)
    || h.realization?.digest!==BuntContinuationRealization.hash(realized)
    || !same(h.realization?.source,receipt.source)
    || !same(defense[0].settlementReceipt,receipt) || !same(defense[0].execution,receipt.execution)
    || !same(defense[0].actionFacts,receipt.execution.actionFacts) || !same(defense[0].defensiveAttribution,receipt.execution.defensiveAttribution)
    || pa[0].eventId!==receipt.paEventId || defense[0].eventId!==receipt.defensiveEventId
    || !same(pa[0].before,receipt.before) || !same(pa[0].after,receipt.after) || pa[0].result!==receipt.execution.scoring.result
    || receipt.battingSlotAfter!==(receipt.before.battingSlot+1)%receipt.lineupLength
    || !same(receipt.settlement.baseChanges,receipt.after.runners) || receipt.settlement.settlementApplied!==true
    || (receipt.execution.scoring.status==='pendingG3' && match.gameRecord?.scoringGaps?.filter(g=>g.eventId===receipt.paEventId && same(g.evidence,receipt.execution.scoring)).length!==1)
    || ![receipt.paEventId,receipt.defensiveEventId].every(id=>match.gameRecord?.eventRefs?.filter(e=>e.eventId===id).length===1)) {
    throw Error('BUNT_CONTINUATION_CORRUPT_RECEIPT');
  }
  return receipt;
}

function ensureHighSchoolBuntContinuation(match) {
  if(getHighSchoolNpcGroundBuntReceipt(match) || getHighSchoolBuntContinuationReceipt(match))return null;
  const input=getHighSchoolBuntContinuationInput(match), h=match.buntBallInPlayState;
  if(h.realization) {BuntContinuationRealization.validate(h.realization,input);return h.realization;}
  const staged=JSON.parse(JSON.stringify(match)), cursor=staged.simulationCursor;
  const sample=nextHighSchoolMatchSimulationRandom(staged);
  const realization=BuntContinuationRealization.realize({...input,sample,sampling:{authority:'nextHighSchoolMatchSimulationRandom',
    seed:staged.simulationSeed,cursorBefore:cursor,cursorAfter:staged.simulationCursor,derivedDraws:'FNV1a32(version,sample,pitchIdentity,stage+actorId)',
    assumption:'v0.1 game design, uncalibrated'}});
  staged.buntBallInPlayState={...h,realization};Object.assign(match,staged);return realization;
}

function prepareHighSchoolBuntContinuationDecision(match) {
  const r=ensureHighSchoolBuntContinuation(match);if(!r)return null;
  if(match.activeSituation?.type==='buntDefensiveDecision' && !MatchSituationLifecycle.canResumeSimulation(match.activeSituation))return match.activeSituation;
  const routes=BuntContinuationRealization.routes(r), primary=r.actors.find(a=>a.id===r.primaryId);
  const situation={playerPosition:primary.position,ballContext:{type:r.trajectory.kind},outs:match.outs,runners:match.runners,
    forceState:getHighSchoolDefensiveForceState(match),scoreContext:{},familyId:'bunt',batterId:match.currentBatter};
  const classification=classifyHighSchoolMatchDefensiveOpportunity(match,situation,routes,primary.id==='player');
  const admitted=classification.eventClassification==='playerMeaningfulDecision';
  applyHighSchoolMatchDefensiveDecisionDensity(match,classification.density,admitted);
  if(!admitted)return null;
  let active=MatchSituationLifecycle.createSituation({type:'buntDefensiveDecision',situationId:r.identity+'|decision',
    actor:{id:primary.id,position:primary.position},sourceAuthority:BuntContinuationRealization.VERSION,
    sourcePhysicalStateRef:r.source.pitchIdentity,contextSnapshot:{paIdentity:r.source.paIdentity,realizationDigest:r.digest,before:r.before},legalRoutes:routes});
  active=MatchSituationLifecycle.admitSituation(active,{playerOwnsDecision:true});active=MatchSituationLifecycle.presentSituation(active);
  match.buntResumeState={simulationPhase:match.simulationPhase,momentIndex:match.momentIndex,currentMomentId:match.currentMomentId,currentDomain:match.currentDomain};
  match.activeSituation=active;match.momentIndex=1;match.currentMomentId=active.situationId;match.simulationPhase='moment_2_ready';match.currentDomain='defense';
  const assignment='短打仍在場內；讀取補位與跑者後，選擇這一球的傳球目標。';
  recordHighSchoolMatchSimulationEvent(match,{type:'meaningfulMomentReached',momentId:active.situationId,inning:match.inning,half:match.half,
    buntPAIdentity:r.source.paIdentity,buntPitchIdentity:r.source.pitchIdentity,outs:match.outs,assignment,presentation:assignment});
  return active;
}

function settleHighSchoolBuntContinuation(match, routeId='buntFirst') {
  if(getHighSchoolNpcGroundBuntReceipt(match) || getHighSchoolBuntContinuationReceipt(match))return null;
  const input=getHighSchoolBuntContinuationInput(match), r=match.buntBallInPlayState.realization;
  BuntContinuationRealization.validate(r,input);
  const staged=JSON.parse(JSON.stringify(match)), active=staged.activeSituation;
  const playerDecision=active?.type==='buntDefensiveDecision' && active.lifecycleState==='presented';
  if(active && !MatchSituationLifecycle.canResumeSimulation(active) && !playerDecision)throw Error('BUNT_CONTINUATION_OTHER_DECISION_PENDING');
  if(playerDecision && (active.contextSnapshot.realizationDigest!==r.digest || active.sourcePhysicalStateRef!==r.source.pitchIdentity
    || active.actor.id!==r.primaryId))throw Error('BUNT_CONTINUATION_STALE_DECISION');
  if(!playerDecision && routeId!=='buntFirst')throw Error('BUNT_CONTINUATION_UNOWNED_DECISION');
  const execution=BuntContinuationRealization.execute(r,routeId), resolution=execution.runnerSettlement, identity=execution.identity;
  const thirdOut=finalizeHighSchoolDefensiveThirdOut(staged,input.before,{...resolution,runnerSettlement:resolution});
  const settlement={version:DefensiveRunnerThrowSettlementFoundation.VERSION,owner:BuntContinuationRealization.VERSION,identity:identity+'|settlement',before:input.before,outsBefore:input.before.outs,
    outsAfter:thirdOut.outsAfter,baseChanges:thirdOut.basesAfter,runChanges:thirdOut.legalScoringRunnerIds,thirdOut,settlementApplied:false};
  const applied=applyHighSchoolDefensiveSettlementFacts(staged,settlement,BuntContinuationRealization.VERSION);
  const after={inning:staged.inning,half:staged.half,outs:staged.outs,scores:{...staged.scores},runners:staged.runners.slice()};
  const result=execution.scoring.result, paEventId=identity+'|pa', defensiveEventId=identity+'|defense';
  let assignment=execution.physical.caughtBeforeGround?'短打小飛球在落地前被接住；打者出局，原跑者回壘，封殺鏈解除。':execution.contest.out
    ?'短打控球、傳接及觸壘已完成，目標跑者出局。':'短打守備未趕上跑者；安全上壘，安打／失誤／犧牲分類仍待記錄契約判定。';
  if(execution.scoring.status==='pendingG3'&&result==='out')assignment+=' 出局事實已成立；犧牲／打數分類仍待記錄契約判定。';
  const metadata={sourceAuthority:'offensiveBuntPAState.pitchHistory',outcomeAuthority:BuntContinuationRealization.VERSION,
    buntPAIdentity:r.source.paIdentity,buntPitchIdentity:r.source.pitchIdentity,buntSettlementIdentity:identity,physicalTruth:r.source.physicalTruth,
    offenseTeam:staged.offenseTeam,inning:staged.inning,half:staged.half,batterId:input.before.batterId,before:input.before,after,
    runnerChanges:normalizeHighSchoolTerminalRunnerChanges(resolution,thirdOut),scoringRunnerIds:thirdOut.legalScoringRunnerIds,thirdOutResolution:thirdOut};
  recordHighSchoolMatchPlateAppearanceEvidence(staged,input.before.batterId,result,0);
  recordHighSchoolMatchSimulationEvent(staged,{...metadata,eventId:paEventId,type:'plateAppearance',presentationImportance:'hidden',result,
    scoringClassification:execution.scoring,runsBattedIn:0,rbiPending:applied.runChanges.length>0,
    currentBatterAfter:getHighSchoolMatchNextLineupBatter(staged,staged.offenseTeam)?.id||''});
  const event=recordHighSchoolMatchSimulationEvent(staged,{...metadata,eventId:defensiveEventId,type:'defensivePlay',
    presentationImportance:'attention',eventClassification:playerDecision?'playerMeaningfulDecision':r.primaryId==='player'?'playerRoutinePlay':'ordinaryPlay',
    fielderId:r.primaryId,assignment,presentation:assignment,execution,actionFacts:execution.actionFacts,
    defensiveAttribution:execution.defensiveAttribution,outsCreated:resolution.outsCreated});
  const playerActions=execution.actionFacts.actions.filter(a=>a.actorId==='player');
  if(playerActions.length) {
    const creditedOuts=execution.defensiveAttribution.retirements.filter(r=>r.participantActorIds.includes('player')).length;
    staged.playerContribution.outsCreated+=creditedOuts;
    staged.playerBuntHandlingEvidence=[...(staged.playerBuntHandlingEvidence||[]),{identity,actorId:'player',
      actionIds:playerActions.map(a=>a.identity),creditedOuts,classification:playerDecision?'playerMeaningfulDecision':'playerRoutinePlay',
      contributionAuthority:'completed actor actions; no new ability/growth formula'}];
  }
  advanceHighSchoolMatchBattingOrder(staged,staged.offenseTeam);staged.currentAssignment=assignment;
  const receipt={version:BuntContinuationRealization.VERSION,status:'committed',identity,source:r.source,realizationDigest:r.digest,realization:r,
    before:input.before,after,execution,settlement:applied,paEventId,defensiveEventId,
    lineupLength:staged.rosters[staged.offenseTeam].lineup.length,battingSlotAfter:staged.battingOrderIndex[staged.offenseTeam],nextBatterId:staged.currentBatter};
  receipt.digest=BuntContinuationRealization.hash(receipt);
  event.settlementReceipt=JSON.parse(JSON.stringify(receipt));
  staged.buntBallInPlayState={...staged.buntBallInPlayState,continuationReceipt:receipt};
  if(typeof OfficialScoring!=='undefined')OfficialScoring.apply(staged);
  if(playerDecision) {
    let closed=MatchSituationLifecycle.recordDecision(active,{selectedRoute:routeId});
    closed=MatchSituationLifecycle.beginExecution(closed,{selectedRoute:routeId});
    closed=MatchSituationLifecycle.resolveSituation(closed,{executionEvidence:execution});
    closed=MatchSituationLifecycle.markSettled(closed,{identity:applied.identity});
    staged.activeSituation=MatchSituationLifecycle.closeSituation(closed,{reason:'sameBuntCommitted'});
    Object.assign(staged,staged.buntResumeState);staged.buntResumeState=null;
  }
  assertHighSchoolMatchStateIntegrity(staged,'bunt-continuation-transaction');getHighSchoolBuntContinuationReceipt(staged);
  Object.assign(match,staged);return event;
}

function advanceHighSchoolBuntContinuation(match) {
  const h=match?.buntBallInPlayState;
  if(!h || match.offensiveBuntPAState?.paResult!=='ballInPlayPendingDefense')return null;
  if(getHighSchoolNpcGroundBuntReceipt(match) || getHighSchoolBuntContinuationReceipt(match))return null;
  if(!h.continuationPresented)return null;
  const staged=JSON.parse(JSON.stringify(match));
  if(prepareHighSchoolBuntContinuationDecision(staged)) {Object.assign(match,staged);return 'decision';}
  const event=settleHighSchoolBuntContinuation(staged);Object.assign(match,staged);return event;
}

// Migration is limited to the previously recorded missing-owner failure. It
// validates the original source before enabling playback and preserves the FAIL.
function recoverHighSchoolLegacyBuntBlock(match) {
  if(!match?.playbackFailure?.message?.includes('BUNT_FALLBACK_SETTLEMENT_OWNER_MISSING'))return false;
  const staged=JSON.parse(JSON.stringify(match));
  ensureHighSchoolBuntContinuation(staged);
  if(!staged.buntBallInPlayState?.realization)return false;
  staged.buntBallInPlayState.continuationPresented=true;
  staged.recoveredPlaybackFailures=[...(staged.recoveredPlaybackFailures||[]),staged.playbackFailure];
  staged.playbackFailure=null;Object.assign(match,staged);return true;
}
