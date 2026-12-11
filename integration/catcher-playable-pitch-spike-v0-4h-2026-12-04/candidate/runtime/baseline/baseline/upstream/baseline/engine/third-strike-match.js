// Production bridge for a detailed, already resolved third-strike pitch.
function captureHighSchoolThirdStrikeActors(match) {
  const names={P:'投手',C:'捕手','1B':'一壘手','2B':'二壘手','3B':'三壘手',SS:'游擊手',LF:'左外野手',CF:'中外野手',RF:'右外野手'};
  TeamRosterFoundation.assertActiveDefense(match.rosters[match.defenseTeam]);
  return Object.keys(names).map(position=>{
    const a=getCurrentHighSchoolMatchDefender(match,match.defenseTeam,position);
    if(!a || a.id==='player'&&!match.playerEntryCompleted)throw Error('THIRD_STRIKE_INACTIVE_ACTOR');
    const capabilities=getDefensiveSimulationCapability(a.id==='player'?player:a,names[position],match);
    return {id:a.id,position,speed:Number.isFinite(a.speed)?a.speed:5,capabilities,
      capabilitySource:a.id==='player'?'player.baseballSkills+traits':a.source,
      ...(position==='C'?{reception:a.id==='player'?{id:a.id,position,source:'canonical-player',
        raw:{skills:JSON.parse(JSON.stringify(player.baseballSkills)),ballSense:player.ballSense,fitness:player.fitness,observe:player.observe},capabilities}:
        {id:a.id,position,source:a.source,raw:{defense:a.defense,arm:a.arm,speed:a.speed},
          capabilities:{fielding:a.defense,catching:a.defense,reaction:a.defense}}}:{})};
  });
}
function captureHighSchoolThirdStrikePitchBefore(match,pitchIdentity) {
  return {matchId:match.id,matchSeed:match.simulationSeed,pitchIdentity,inning:match.inning,half:match.half,
    outs:match.outs,runners:match.runners.slice(),scores:{...match.scores},batterId:match.currentBatter,
    battingSlot:match.battingOrderIndex[match.offenseTeam],actors:captureHighSchoolThirdStrikeActors(match)};
}
function getHighSchoolThirdStrikeInput(match,state) {
  const pitch=state?.pitchHistory?.at(-1),actors=captureHighSchoolThirdStrikeActors(match);
  const before={inning:match.inning,half:match.half,outs:match.outs,runners:match.runners.slice(),scores:{...match.scores},
    batterId:match.currentBatter,battingSlot:match.battingOrderIndex[match.offenseTeam]};
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const candidate=match.plateDecisionState?.paIdentity===state?.paIdentity?match.plateDecisionState.pitchBefore:state?.context?.thirdStrikePitchBefore;
  const atPitch=candidate?.pitchIdentity===pitch?.pitch?.pitchId?candidate:null;
  if(!state?.completed||state.result!=='strikeout'||state.resultApplied||state.batterId!==match.currentBatter
    ||getHighSchoolMatchLineupBatter(match,match.offenseTeam)?.id!==state.batterId
    ||state.context.inning!==match.inning||state.context.half!==match.half||state.context.pitcherId!==actors.find(a=>a.position==='P').id
    ||(state.context.thirdStrikeCatcher && !same(state.context.thirdStrikeCatcher,captureHighSchoolThirdStrikeCatcher(match)))
    ||(!atPitch && (state.context.outs!==before.outs||!same(state.context.runners,before.runners)||!same(state.context.scores,before.scores)))
    ||(atPitch && !same(atPitch,captureHighSchoolThirdStrikePitchBefore(match,pitch?.pitch?.pitchId))))throw Error('THIRD_STRIKE_UNCLOSED_OR_STALE');
  const source={matchId:match.id,matchSeed:match.simulationSeed,paIdentity:state.paIdentity,batterId:state.batterId,
    pitcherId:actors.find(a=>a.position==='P').id,pitchEvent:JSON.parse(JSON.stringify(pitch)),
    offenseTeam:match.offenseTeam,defenseTeam:match.defenseTeam,offenseTeamId:match.gameRecord[match.offenseTeam+'TeamId'],
    defenseTeamId:match.gameRecord[match.defenseTeam+'TeamId'],opportunityDecisionId:match.gameExposureState?.opportunitySnapshot?.decisionId||null};
  ThirdStrikeContinuation.validatePitch(source);
  const runners=[state.batterId,...before.runners.filter(Boolean)].map(id=>{const a=getHighSchoolMatchSimulationEntity(match,id);return {id,speed:Number.isFinite(a?.speed)?a.speed:5};});
  return {source,before,actors,runners,rngCursor:match.simulationCursor};
}
function resolveHighSchoolCapturedThirdStrikeReception(match,state) {
  if(state?.result!=='strikeout')return null;
  const tip=state.pitchHistory?.at(-1)?.foulContact;
  if(tip){
    PitchPALifecycle.validateFoul(tip);if(tip.kind!=='foulTip'||!tip.reception.legallyCaught)throw Error('FOUL_CONTACT_IS_NOT_UNCAUGHT_STRIKE');
    return {gameId:match.id,paIdentity:state.paIdentity,batterId:state.batterId,inning:match.inning,half:match.half,
      outsBefore:match.outs,runnersBefore:match.runners.slice(),scoresBefore:{...match.scores},tipReceipt:tip,
      execution:{identity:tip.identity,status:'completed',caught:true,catchBeforeGround:true,catcherId:tip.reception.catcherId,
        pitcherId:state.context.pitcherId,pitchIdentity:tip.pitchId,strikeType:'foulTip',possession:tip.reception.possession}};
  }
  const input=getHighSchoolThirdStrikeInput(match,state),cached=match.thirdStrikeReceptionState;
  const signature=ThirdStrikeContinuation.hash(input);
  if(cached?.paIdentity===state.paIdentity){
    if(cached.signature!==signature||ThirdStrikeContinuation.hash(cached.input)!==signature
      ||cached.proofDigest!==ThirdStrikeContinuation.hash(cached.proof))throw Error('THIRD_STRIKE_RECEPTION_STALE');
    return cached.proof;
  }
  const c=input.actors.find(a=>a.position==='C');
  const reception=ThirdStrikeContinuation.receive(input.source,c,BattedBallPhysical.deterministicUnit('g1-c-third-strike-catch',state.paIdentity,c.id));
  const proof={gameId:match.id,paIdentity:state.paIdentity,batterId:state.batterId,inning:match.inning,half:match.half,
    outsBefore:match.outs,runnersBefore:match.runners.slice(),scoresBefore:{...match.scores},...reception};
  if(c.id==='player'){proof.playerSource=input.source;proof.playerCatcherSnapshot=c;}
  match.thirdStrikeReceptionState={version:'third-strike-reception-cache-v1',paIdentity:state.paIdentity,signature,input,proof,proofDigest:ThirdStrikeContinuation.hash(proof)};return proof;
}
function getHighSchoolThirdStrikeReceipt(match) {
  const pending=match?.thirdStrikeContinuationState;if(!pending)return null;
  const receipt=pending.receipt,identity=pending.realization.source.pitchEvent.pitch.pitchId+'|uncaught-continuation';
  const events=(match.simulationLog||[]).filter(e=>e.thirdStrikeContinuationIdentity===identity);
  if(!receipt&&!events.length)return null;
  const plain=receipt&&JSON.parse(JSON.stringify(receipt));if(plain)delete plain.digest;
  const pa=events.filter(e=>e.type==='plateAppearance'),def=events.filter(e=>e.type==='defensivePlay');
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  if(!receipt||receipt.status!=='committed'||receipt.version!==ThirdStrikeContinuation.VERSION||receipt.digest!==ThirdStrikeContinuation.hash(plain)
    ||receipt.source.matchId!==match.id||receipt.source.matchSeed!==match.simulationSeed
    ||!same(receipt.realization,pending.realization)||pa.length!==1||def.length!==1||!same(def[0].settlementReceipt,receipt)
    ||pa[0].eventId!==receipt.paEventId||def[0].eventId!==receipt.defensiveEventId
    ||pa[0].result!=='strikeout'||!same(pa[0].before.runners,receipt.before.runners)||pa[0].after.outs!==receipt.after.outs
    ||!same(pa[0].after.runners,receipt.after.runners)||!same(pa[0].after.scores,receipt.after.scores)
    ||!same(def[0].execution,receipt.execution)||!same(def[0].actionFacts,receipt.execution.actionFacts)||!same(def[0].defensiveAttribution,receipt.execution.defensiveAttribution)
    ||!same(pa[0].thirdStrikeContinuation?.source,receipt.source)||!same(pa[0].thirdStrikeContinuation?.realization,receipt.realization)
    ||!same(pa[0].thirdStrikeContinuation?.execution,receipt.execution)||pa[0].currentBatterAfter!==receipt.nextBatterId
    ||![receipt.paEventId,receipt.defensiveEventId].every(id=>match.gameRecord.eventRefs.filter(r=>r.eventId===id).length===1)
    ||receipt.battingSlotAfter!==(receipt.before.battingSlot+1)%receipt.lineupLength)throw Error('THIRD_STRIKE_CORRUPT_RECEIPT');
  return receipt;
}
function prepareHighSchoolThirdStrikeContinuation(match,state,choice,mode='offensive') {
  if(state?.result!=='strikeout')return null;
  const staged=JSON.parse(JSON.stringify(match)),s=JSON.parse(JSON.stringify(state));
  const proof=resolveHighSchoolCapturedThirdStrikeReception(staged,s);
  if(proof.execution.caught){Object.assign(match,staged);return null;}
  const input={...getHighSchoolThirdStrikeInput(staged,s),reception:{input:proof.input,execution:proof.execution}};
  const existing=staged.thirdStrikeContinuationState;
  if(existing?.paIdentity===s.paIdentity){
    if(getHighSchoolThirdStrikeReceipt(staged))return existing;
    ThirdStrikeContinuation.validate(existing.realization,input);return existing;
  }
  const realization=ThirdStrikeContinuation.realize({...input,sample:BattedBallPhysical.deterministicUnit('g2-third-strike-continuation',s.paIdentity,input.source.pitchEvent.pitch.pitchId)});
  staged.thirdStrikeContinuationState={version:ThirdStrikeContinuation.VERSION,paIdentity:s.paIdentity,status:'pending',mode,
    realization,selectedChoice:choice?JSON.parse(JSON.stringify(choice)):null,statePath:mode==='offensive'?'offensivePlateAppearanceState':'ordinaryDefensivePlateAppearanceState',
    resume:{simulationPhase:staged.simulationPhase,momentIndex:staged.momentIndex,currentMomentId:staged.currentMomentId,currentDomain:staged.currentDomain}};
  const assignment=realization.eligible?'第三好球形成三振，捕手未接住；打者成為跑者，出局尚未成立。':'第三好球形成三振；投球時一壘有人且少於兩出局，打者無跑者資格；規則出局與活球跑者續行尚待正式結算。';
  staged.currentAssignment=assignment;
  staged.simulationPhase=staged.momentIndex===0?'moment_1_resolved':'moment_3_resolved';staged.currentDomain='flow';
  recordHighSchoolMatchSimulationEvent(staged,{type:'thirdStrikePending',paIdentity:s.paIdentity,pitchIdentity:input.source.pitchEvent.pitch.pitchId,
    inning:staged.inning,half:staged.half,outs:staged.outs,runners:staged.runners,scores:staged.scores,
    assignment,presentation:assignment,pitchEvent:input.source.pitchEvent,reception:proof.execution,
    strikeoutEstablished:true,batterRunnerEligible:realization.eligible,actualOutsPending:true});
  Object.assign(match,staged);return match.thirdStrikeContinuationState;
}
function prepareHighSchoolThirdStrikePlayerDecision(match) {
  const state=match.thirdStrikeContinuationState,r=state.realization;
  const c=r.actors.find(a=>a.position==='C'),routes=ThirdStrikeContinuation.routes(r);
  const classification=classifyHighSchoolMatchDefensiveOpportunity(match,{familyId:'thirdStrike',playerPosition:'C',outs:r.before.outs,
    runners:r.before.runners,ballContext:{type:'uncaughtThirdStrike'},forceState:r.force?{...getHighSchoolDefensiveForceState(match)}:{},scoreContext:{}},routes,c.id==='player');
  const admitted=classification.eventClassification==='playerMeaningfulDecision';
  applyHighSchoolMatchDefensiveDecisionDensity(match,classification.density,admitted);
  if(!admitted)return null;
  let active=MatchSituationLifecycle.createSituation({type:'thirdStrikeDefensiveDecision',situationId:r.source.pitchEvent.pitch.pitchId+'|third-strike-decision',
    actor:{id:c.id,position:'C'},sourceAuthority:ThirdStrikeContinuation.VERSION,sourcePhysicalStateRef:r.source.pitchEvent.pitch.pitchId,
    contextSnapshot:{paIdentity:r.source.paIdentity,realizationDigest:r.digest},legalRoutes:routes});
  active=MatchSituationLifecycle.presentSituation(MatchSituationLifecycle.admitSituation(active,{playerOwnsDecision:true}));
  match.activeSituation=active;match.currentMomentId=active.situationId;match.currentDomain='defense';match.simulationPhase='moment_2_ready';
  recordHighSchoolMatchSimulationEvent(match,{type:'meaningfulMomentReached',momentId:active.situationId,paIdentity:r.source.paIdentity,
    inning:match.inning,half:match.half,outs:match.outs,assignment:'未捕第三好球仍在場內；選擇實際控球後的傳球目標。'});
  return active;
}
function settleHighSchoolThirdStrikeContinuation(match,route='thirdStrikeFirst') {
  if(getHighSchoolThirdStrikeReceipt(match))return null;
  const pending=match.thirdStrikeContinuationState;if(!pending||pending.status!=='pending')return null;
  const staged=JSON.parse(JSON.stringify(match)),p=staged.thirdStrikeContinuationState,r=p.realization,state=staged[p.statePath];
  const proof=resolveHighSchoolCapturedThirdStrikeReception(staged,state);
  ThirdStrikeContinuation.validate(r,{...getHighSchoolThirdStrikeInput(staged,state),reception:{input:proof.input,execution:proof.execution}});
  const active=staged.activeSituation;
  if(active&&!MatchSituationLifecycle.canResumeSimulation(active)&&active.type!=='thirdStrikeDefensiveDecision')throw Error('THIRD_STRIKE_OTHER_DECISION_PENDING');
  if(active?.type==='thirdStrikeDefensiveDecision'&&(active.lifecycleState!=='presented'||active.contextSnapshot.realizationDigest!==r.digest))throw Error('THIRD_STRIKE_STALE_DECISION');
  if(route!=='thirdStrikeFirst'&&active?.type!=='thirdStrikeDefensiveDecision')throw Error('THIRD_STRIKE_UNOWNED_ROUTE');
  const execution=ThirdStrikeContinuation.execute(r,route),facts=execution.runnerFacts;
  const third=resolveHighSchoolThirdOutIntegrity({outsBefore:r.before.outs,outsCreated:facts.outsCreated,runnersBefore:r.before.runners,
    proposedRunnersAfter:facts.runnersAfter,scoringAttempts:facts.scoringAttempts,orderedRetirements:facts.orderedRetirements});
  const identity=execution.identity,paEventId=identity+'|pa',defensiveEventId=identity+'|defense';
  const settlement={version:DefensiveRunnerThrowSettlementFoundation.VERSION,identity:identity+'|settlement',before:r.before,outsBefore:r.before.outs,
    outsAfter:third.outsAfter,baseChanges:third.basesAfter,runChanges:third.legalScoringRunnerIds,thirdOut:third,settlementApplied:false};
  const applied=applyHighSchoolDefensiveSettlementFacts(staged,settlement,ThirdStrikeContinuation.VERSION,{earnedRunStatus:'pendingG3'});
  const after={inning:staged.inning,half:staged.half,outs:staged.outs,scores:{...staged.scores},runners:staged.runners.slice()};
  const runnerFacts={runnerChanges:normalizeHighSchoolTerminalRunnerChanges(facts,third),scoringRunnerIds:third.legalScoringRunnerIds,thirdOutResolution:third,
    sameBallMetadata:{eventId:paEventId,paIdentity:r.source.paIdentity,thirdStrikeContinuationIdentity:identity,currentBatterAfter:getHighSchoolMatchNextLineupBatter(staged,staged.offenseTeam)?.id,
      thirdStrikeContinuation:{version:ThirdStrikeContinuation.VERSION,source:r.source,reception:r.reception,realization:r,execution,realizationDigest:r.digest},
      g3Classification:execution.scoring}};
  if(p.mode==='offensive') {
    staged.currentDomain=p.resume.currentDomain;staged.currentMomentId=p.resume.currentMomentId;staged.momentIndex=p.resume.momentIndex;
    const outcome={batterRunnerEligible:r.eligible,batterRetired:execution.batterRetired,batterReachedFirst:execution.batterReachedFirst};
    staged.offensivePlateAppearanceState.context.thirdStrikeContinuationOutcome=outcome;
    commitHighSchoolOffensiveDecision(staged,p.selectedChoice,null,{thirdStrikeCommit:{runnerFacts,before:r.before,after},
      thirdStrikeCatchProof:proof,resolvedPhase:staged.momentIndex===0?'moment_1_resolved':staged.pendingOffensiveOpportunity?.resumePhase||'moment_3_resolved'});
  } else {
    recordHighSchoolMatchPlateAppearanceEvidence(staged,r.source.batterId,'strikeout',0);
    recordHighSchoolMatchSimulationEvent(staged,{...runnerFacts.sameBallMetadata,type:'plateAppearance',presentationImportance:'hidden',
      result:'strikeout',inning:staged.inning,half:staged.half,offenseTeam:staged.offenseTeam,batterId:r.source.batterId,
      before:r.before,after,runnerChanges:runnerFacts.runnerChanges,scoringRunnerIds:third.legalScoringRunnerIds,thirdOutResolution:third,runsBattedIn:0,
      currentBatterAfter:getHighSchoolMatchNextLineupBatter(staged,staged.offenseTeam)?.id});
    advanceHighSchoolMatchBattingOrder(staged,staged.offenseTeam);
    staged[p.statePath]=JSON.parse(JSON.stringify(OffensivePlateApproach.markResultApplied(state)));
  }
  let assignment=execution.batterRetired?r.eligible?'三振後同球守備完成，打者跑者出局。':'三振成立；一壘占用及出局數使打者依規則出局。':execution.batterReachedFirst?'三振成立但未形成打者出局，打者跑者安全上壘；不是安打。':'三振成立；其他跑者的第三出局先結束半局，打者未完成上壘，沒有追加打者出局。';
  if(third.legalScoringRunnerIds.length)assignment+=' 跑者依活球事實得分；WP／PB／ER／RBI 分類待判。';
  const event=recordHighSchoolMatchSimulationEvent(staged,{type:'defensivePlay',eventId:defensiveEventId,presentationImportance:'attention',
    thirdStrikeContinuationIdentity:identity,paIdentity:r.source.paIdentity,inning:staged.inning,half:staged.half,offenseTeam:staged.offenseTeam,
    batterId:r.source.batterId,before:r.before,after,assignment,presentation:assignment,actionFacts:execution.actionFacts,
    defensiveAttribution:execution.defensiveAttribution,execution});
  if(active?.type==='thirdStrikeDefensiveDecision'){
    let closed=MatchSituationLifecycle.recordDecision(active,{selectedRoute:route});closed=MatchSituationLifecycle.beginExecution(closed,{selectedRoute:route});
    closed=MatchSituationLifecycle.resolveSituation(closed,{executionEvidence:execution});closed=MatchSituationLifecycle.markSettled(closed,{identity:settlement.identity});
    staged.activeSituation=MatchSituationLifecycle.closeSituation(closed);if(p.mode!=='offensive')Object.assign(staged,p.resume);
  }
  const playerCredit=execution.defensiveAttribution.retirements.filter(x=>x.participantActorIds.includes('player')).length;
  staged.playerContribution.outsCreated+=playerCredit;
  const receipt={version:ThirdStrikeContinuation.VERSION,status:'committed',identity,source:r.source,realization:r,execution,before:r.before,after,
    settlement:applied,paEventId,defensiveEventId,lineupLength:staged.rosters[staged.offenseTeam].lineup.length,
    battingSlotAfter:staged.battingOrderIndex[staged.offenseTeam],nextBatterId:staged.currentBatter};
  receipt.digest=ThirdStrikeContinuation.hash(receipt);event.settlementReceipt=JSON.parse(JSON.stringify(receipt));
  staged.thirdStrikeContinuationState={...p,status:'committed',receipt};staged.currentAssignment=assignment;
  if(typeof OfficialScoring!=='undefined')OfficialScoring.apply(staged);
  getHighSchoolThirdStrikeReceipt(staged);assertHighSchoolMatchStateIntegrity(staged,'third-strike-transaction');Object.assign(match,staged);return event;
}
function advanceHighSchoolThirdStrikeContinuation(match) {
  const pending=match.thirdStrikeContinuationState;if(!pending||pending.status!=='pending')return null;
  if(match.activeSituation&&!MatchSituationLifecycle.canResumeSimulation(match.activeSituation))return 'decision';
  const staged=JSON.parse(JSON.stringify(match));
  if(prepareHighSchoolThirdStrikePlayerDecision(staged)){Object.assign(match,staged);return 'decision';}
  const event=settleHighSchoolThirdStrikeContinuation(staged);Object.assign(match,staged);return event;
}

// Detailed NPC pitch entry for legal fixture / an admitted detailed pitch owner.
// Normal compressed NPC PAs are not reinterpreted as unseen caught pitches.
function prepareHighSchoolThirdStrikeDefensivePitch(match,input={}) {
  if(match.activeSituation&&!MatchSituationLifecycle.canResumeSimulation(match.activeSituation))throw Error('THIRD_STRIKE_PITCH_DECISION_PENDING');
  const batter=getHighSchoolMatchLineupBatter(match,match.offenseTeam),pitcher=getCurrentHighSchoolMatchDefender(match,match.defenseTeam,'P');
  if(!batter||batter.id==='player'||!pitcher||match.outs>=3)throw Error('THIRD_STRIKE_NPC_PITCH_NOT_ADMITTED');
  let state=OffensivePlateApproach.createPlateAppearanceState({paIdentity:[match.id,'detailed-npc-pitch',match.inning,match.half,batter.id,
    match.battingOrderIndex[match.offenseTeam],match.outs,getHighSchoolMatchPlayProgressIndex(match)].join('|'),batterId:batter.id,approach:'balancedAttack',
    balls:input.count?.balls||0,strikes:input.count?.strikes||0,context:{pitcherId:pitcher.id,inning:match.inning,half:match.half,
      outs:match.outs,runners:match.runners.slice(),scores:{...match.scores},thirdStrikeCatcher:captureHighSchoolThirdStrikeCatcher(match)}});
  state=OffensivePlateApproach.prepareNextPitch(state,input.pitch||null);
  const before=captureHighSchoolThirdStrikePitchBefore(match,state.pendingPitch.pitchId);
  match.ordinaryDefensivePlateAppearanceState=JSON.parse(JSON.stringify(OffensivePlateApproach.createPlateAppearanceState({...state,context:{...state.context,thirdStrikePitchBefore:before}})));
  match.thirdStrikeDefensivePitchState={version:'detailed-npc-pitch-entry-v0.1',status:'pending',paIdentity:state.paIdentity,
    policy:input.policy==='contactSwing'?'contactSwing':'take',executionOptions:JSON.parse(JSON.stringify(input.executionOptions||{})),before};
  match.simulationPhase='moment_1_resolved';match.currentDomain='flow';
  match.currentAssignment='這個正式投球尚未執行；投手、捕手與打者使用目前名單。';
  return recordHighSchoolMatchSimulationEvent(match,{type:'thirdStrikePitchReady',paIdentity:state.paIdentity,pitchIdentity:state.pendingPitch.pitchId,
    inning:match.inning,half:match.half,outs:match.outs,countBefore:{balls:state.balls,strikes:state.strikes},
    assignment:match.currentAssignment});
}
function advanceHighSchoolThirdStrikeDefensivePitch(match) {
  const entry=match.thirdStrikeDefensivePitchState;if(entry?.status!=='pending')return null;
  const staged=JSON.parse(JSON.stringify(match)),state=staged.ordinaryDefensivePlateAppearanceState;
  if(!state?.pendingPitch||state.paIdentity!==entry.paIdentity||JSON.stringify(entry.before)!==JSON.stringify(captureHighSchoolThirdStrikePitchBefore(staged,state.pendingPitch.pitchId)))throw Error('THIRD_STRIKE_NPC_PITCH_STALE');
  const batter=getHighSchoolMatchSimulationEntity(staged,state.batterId),cap=getOffensiveSimulationCapability(batter);
  const resolved=OffensivePlateApproach.resolveNextPitch(state,{batting:cap.contact,power:cap.power,observe:0,ballSense:0,baseballIQ:0,bats:batter.bats},
    {...entry.executionOptions,decisionRoute:entry.policy,recognitionRoll:0});
  if(!resolved.state.completed||resolved.state.result!=='strikeout')throw Error('THIRD_STRIKE_NPC_ENTRY_NOT_TERMINAL_K');
  staged.ordinaryDefensivePlateAppearanceState=JSON.parse(JSON.stringify(resolved.state));
  const proof=resolveHighSchoolCapturedThirdStrikeReception(staged,resolved.state);
  staged.thirdStrikeDefensivePitchState.status='resolved';
  if(!proof.execution.caught){prepareHighSchoolThirdStrikeContinuation(staged,resolved.state,null,'defensive');Object.assign(match,staged);return staged.simulationLog.at(-1);}
  const before={inning:staged.inning,half:staged.half,outs:staged.outs,scores:{...staged.scores},runners:staged.runners.slice()};
  const facts=applyHighSchoolSimulatedPlateAppearance(staged,'strikeout',state.batterId,staged.offenseTeam);
  const after={inning:staged.inning,half:staged.half,outs:staged.outs,scores:{...staged.scores},runners:staged.runners.slice()};
  recordHighSchoolMatchPlateAppearanceEvidence(staged,state.batterId,'strikeout',0);
  const pa=recordHighSchoolMatchSimulationEvent(staged,{type:'plateAppearance',presentationImportance:'hidden',paIdentity:state.paIdentity,result:'strikeout',
    thirdStrikeCatch:proof,batterId:state.batterId,offenseTeam:staged.offenseTeam,inning:staged.inning,half:staged.half,before,after,...facts,
    currentBatterAfter:getHighSchoolMatchNextLineupBatter(staged,staged.offenseTeam)?.id});
  advanceHighSchoolMatchBattingOrder(staged,staged.offenseTeam);
  staged.ordinaryDefensivePlateAppearanceState=JSON.parse(JSON.stringify(OffensivePlateApproach.markResultApplied(resolved.state)));
  staged.currentAssignment='捕手在球落地前確實接住第三好球，三振出局。';
  const event=recordHighSchoolMatchSimulationEvent(staged,{type:'thirdStrikeCaught',paIdentity:state.paIdentity,pitchIdentity:resolved.event.pitch.pitchId,
    inning:staged.inning,half:staged.half,outs:staged.outs,before,after,paEventId:pa.eventId,assignment:'捕手在球落地前確實接住第三好球，三振出局。'});
  assertHighSchoolMatchStateIntegrity(staged,'detailed-npc-caught-third-strike');Object.assign(match,staged);return event;
}

function resolveHighSchoolOffensiveDecision(match,choice,tier,options={}) {
  if(match.countRunnerIntent?.status==='pending'&&!options.countCommitTransaction&&!match.offensivePlateAppearanceState?.context?.sameBallExecution){
    const staged=JSON.parse(JSON.stringify(match)),result=resolveHighSchoolOffensiveDecision(staged,choice,tier,{...options,countCommitTransaction:true});Object.assign(match,staged);return result;
  }
  if(!choice||choice.matchMomentId!==getHighSchoolYearOneMomentId(match)||!isOffensiveDecisionChoiceLegal(choice,match))return false;
  // The existing pitch owner forms truth on its admitted live match, retaining
  // its in-memory ball-in-play admission. Only K settlement is detached below.
  const state=resolveHighSchoolOffensivePlateAppearance(match,choice,options.plateAppearance||{});
  if(!state?.completed||state.resultApplied)return false;
  if(state.result!=='strikeout')return commitHighSchoolOffensiveDecision(match,choice,tier,options);
  const staged=JSON.parse(JSON.stringify(match)),proof=resolveHighSchoolCapturedThirdStrikeReception(staged,state);
  if(proof.execution.caught){
    const completed=commitHighSchoolOffensiveDecision(staged,choice,tier,{...options,thirdStrikeCatchProof:proof});
    Object.assign(match,staged);return completed;
  }
  prepareHighSchoolThirdStrikeContinuation(staged,state,choice);
  settleHighSchoolThirdStrikeContinuation(staged);
  Object.assign(match,staged);return match.completedMoments.at(-1);
}
