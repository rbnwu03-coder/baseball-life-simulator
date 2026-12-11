// Formal adapter. All stages settle on a detached match; no fixture results enter it.
function captureHighSchoolFlyRetouchActors(match,subject=player){
  TeamRosterFoundation.assertActiveDefense(match.rosters[match.defenseTeam]);
  return TeamRosterFoundation.POSITION_ORDER.map(position=>{
    const actor=getCurrentHighSchoolMatchDefender(match,match.defenseTeam,position),family=['LF','CF','RF'].includes(position)?'外野手':TeamRosterFoundation.POSITION_LABELS[position];
    if(!actor||actor.id==='player'&&!match.playerEntryCompleted)throw Error('FLY_RETOUCH_INACTIVE_ACTOR');
    const cap=getDefensiveSimulationCapability(actor.id==='player'?subject:actor,family,match);
    return {id:actor.id,position,speed:actor.speed,capabilitySource:actor.id==='player'?'player.baseballSkills+traits':actor.source,capabilityFamily:family,
      raw:actor.id==='player'?{skills:JSON.parse(JSON.stringify(subject.baseballSkills)),fitness:subject.fitness,ballSense:subject.ballSense,observe:subject.observe,discipline:subject.discipline}:
        {defense:actor.defense,arm:actor.arm,speed:actor.speed,contact:actor.contact},capabilities:{...cap,catching:cap.catching??cap.fielding}};
  });
}
function getHighSchoolFlyRetouchChoices(match){
  const p=match.flyRetouchState;if(!p||!['pending','appealWaiting'].includes(p.phase))return [];
  if(p.phase==='appealWaiting'&&!match.activeSituation)return [{routeId:'flyContinueAppeal',matchDecision:'flyContinueAppeal',matchMomentId:match.currentMomentId,text:'繼續完成本球申訴與得分裁決',executionOnly:true}];
  return (match.activeSituation?.legalRoutes||[]).map(r=>({...r,matchMomentId:match.activeSituation.situationId}));
}
function buildHighSchoolFlyRetouchRoutes(source,phase){
  const make=(id,text,extra={})=>({routeId:id,matchDecision:id,text,objective:extra.base?'retireRunner':'controlBall',baseballValue:extra.base?'runnerOut':'control',riskProfile:extra.base?'contest':'contain',...extra});
  if(phase==='pending')return [make('flyHold','接近原飛球，控制後先守住跑者'),...(source.offerBatterRoute?[make('flyToFirst','若球落地，控制後傳一壘處理打者跑者',{base:'first',runnerId:source.batterId})]:[]),...source.runners.map(r=>make('flyTo'+['First','Second','Third','Home'][r.origin],
    '處理原飛球後傳'+['二壘','三壘','本壘'][r.origin-1]+'，處理該跑者',{base:['second','third','home'][r.origin-1],runnerId:r.id}))];
  return [make('flyCloseAppeal','不提出本球申訴，完成得分裁決'),...source.runners.flatMap(r=>[
    make('flyAppealEarly'+r.origin,'持球回傳'+['一壘','二壘','三壘'][r.origin-1]+'，申訴該跑者早離壘',{base:['first','second','third'][r.origin-1],runnerId:r.id,reason:'earlyLeave',intent:true}),
    make('flyTouch'+r.origin,'只把球交回'+['一壘','二壘','三壘'][r.origin-1]+'，不表示申訴',{base:['first','second','third'][r.origin-1],runnerId:r.id,reason:'earlyLeave',intent:false}),
    ...(r.origin<3?[make('flyAppealMissed'+r.origin,'持球觸及'+['二壘','三壘'][r.origin-1]+'，申訴該跑者漏壘',{base:['second','third'][r.origin-1],runnerId:r.id,reason:'missedBase',intent:true})]:[])
  ]),make('flyAppealBatter','持球觸及一壘，申訴打者跑者漏踩一壘',{base:'first',runnerId:source.batterId,reason:'missedBase',intent:true})];
}
function validateHighSchoolFlyRetouchState(match,subject=player){
  const p=match.flyRetouchState;if(!p)return true;
  const s=p.source;FlyRetouchRules.validateSource(s);
  if(s.matchId!==match.id||s.seed!==match.simulationSeed)throw Error('FLY_RETOUCH_STALE_GAME');
  if(p.receipt){FlyRetouchRules.validateReceipt(p.receipt);if(p.receipt.source.digest!==s.digest)throw Error('FLY_RETOUCH_RECEIPT_SOURCE');}
  if(p.phase==='committed'){
    const events=match.simulationLog.filter(e=>e.flyRetouchIdentity===s.identity),pa=events.filter(e=>e.type==='plateAppearance');
    if(p.receipt.phase!=='committed'||!p.eventRef||match.gameRecord.eventRefs.filter(r=>r.eventId===p.eventRef).length!==1
      ||(p.receipt.ball.ballState==='dead'?pa.length!==0:pa.length!==1)||!events.some(e=>e.flyRetouchReceipt&&e.flyRetouchReceipt.digest===p.receipt.digest))throw Error('FLY_RETOUCH_COMMIT_CORRUPT');
    return true;
  }
  const pa=match.ordinaryDefensivePlateAppearanceState,a=match.flyBallCatchState?.admission,same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  if(!a||a.continuation!=='detailedFlyRetouch'||a.admittedAt!=='beforePitch'||a.paIdentity!==s.paIdentity||pa?.paIdentity!==s.paIdentity
    ||a.gameId!==match.id||a.batterId!==s.batterId||a.inning!==s.inning||a.half!==s.half||a.offenseTeam!==s.offenseTeam||a.defenseTeam!==s.defenseTeam
    ||a.outs!==s.before.outs||!same(a.runners,s.before.runners)||!same(a.scores,s.before.scores)||!same(a.flyRetouch,p.control)
    ||!same(pa.battedBallPhysicalTruth,s.physical)||!same(pa.pitchHistory.at(-1).pitch,s.pitch)||match.currentBatter!==s.batterId
    ||match.inning!==s.inning||match.half!==s.half||match.offenseTeam!==s.offenseTeam||match.defenseTeam!==s.defenseTeam
    ||match.simulationCursor!==s.cursor||match.outs!==s.before.outs||!same(match.runners,s.before.runners)||!same(match.scores,s.before.scores)
    ||!same(captureHighSchoolFlyRetouchActors(match,subject),s.actors))throw Error('FLY_RETOUCH_STALE_SOURCE');
  return true;
}
function publishHighSchoolFlyRetouchStage(match){
  const p=match.flyRetouchState,s=p.source,routes=buildHighSchoolFlyRetouchRoutes(s,p.phase);
  const primary=s.actors.find(a=>a.id===s.primaryId),holder=p.receipt?.possession.holderId||primary.id;
  const owned=p.playerAdmitted&&holder==='player';match.activeSituation=null;
  match.currentMomentId=s.identity+'|'+p.phase+'|'+(p.receipt?.appeals.length||0);match.currentDomain='defense';match.momentIndex=1;
  match.simulationPhase=owned||p.phase==='appealWaiting'?'moment_2_ready':p.resume.simulationPhase;
  match.currentAssignment=p.phase==='pending'?'原飛球尚未接觸守備員；依球與跑者判斷處理路線。':'本球實際動作已保留；申訴窗口尚未關閉，出局、得分與記錄等待最後裁決。';
  if(owned){
    let a=MatchSituationLifecycle.createSituation({type:'flyRetouchDecision',situationId:match.currentMomentId,gameId:match.id,inning:match.inning,half:match.half,
      paIdentity:s.paIdentity,actor:{id:'player',role:'fielder'},sourceAuthority:FlyRetouchRules.VERSION,sourcePhysicalStateRef:s.pitch.pitchId,
      contextSnapshot:{paIdentity:s.paIdentity,pitchIndex:match.ordinaryDefensivePlateAppearanceState.pitchNumber,count:s.pitch.count||{balls:0,strikes:0},presentationText:match.currentAssignment},legalRoutes:routes});
    a=MatchSituationLifecycle.admitSituation(a,{supported:true,playerOwnsDecision:true});match.activeSituation=MatchSituationLifecycle.presentSituation(a);
  }
  const e=recordHighSchoolMatchSimulationEvent(match,{type:'meaningfulMomentReached',momentId:match.currentMomentId,presentationImportance:'attention',
    eventClassification:owned?'playerMeaningfulDecision':'ordinaryPlay',flyRetouchPhase:p.phase,flyRetouchIdentity:s.identity,paIdentity:s.paIdentity,pitchIdentity:s.pitch.pitchId,
    countBefore:s.pitch.count||{balls:0,strikes:0},batterId:s.batterId,visibleRoutes:getHighSchoolFlyRetouchChoices(match),actor:{id:holder,role:owned?'fielder':'flowAcknowledgement'},
    inning:match.inning,half:match.half,outs:match.outs,runners:match.runners,scores:match.scores,assignment:match.currentAssignment});
  while(getHighSchoolPresentedEventCursor(match)<=e.sequence)advanceHighSchoolPresentationCursor(match);
  return e;
}
function prepareHighSchoolFlyRetouch(match,options={},resume={}){
  if(match.flyRetouchState?.source.paIdentity===match.flyBallCatchState?.admission?.paIdentity){validateHighSchoolFlyRetouchState(match);return match.simulationLog.filter(e=>e.flyRetouchIdentity===match.flyRetouchState.source.identity).at(-1)||null;}
  const staged=JSON.parse(JSON.stringify(match)),state=staged.flyBallCatchState,pa=staged.ordinaryDefensivePlateAppearanceState;
  if(!state?.defenderContext?.defenderId||state.admission?.continuation!=='detailedFlyRetouch')throw Error('FLY_RETOUCH_ADMISSION_REQUIRED');
  const control=state.admission.flyRetouch||{},actors=captureHighSchoolFlyRetouchActors(staged),primaryId=state.defenderContext.defenderId;
  const runners=staged.runners.map((id,i)=>{if(!id)return null;const actor=getHighSchoolMatchSimulationEntity(staged,id),intent=control.runners?.[i+1]||{mode:'hold',lead:0};return {id,origin:i+1,speed:actor.speed,intent};}).filter(Boolean);
  const source=FlyRetouchRules.admit({matchId:staged.id,seed:staged.simulationSeed,cursor:staged.simulationCursor,paIdentity:pa.paIdentity,pitch:pa.pitchHistory.at(-1).pitch,
    physical:pa.battedBallPhysicalTruth,inning:staged.inning,half:staged.half,offenseTeam:staged.offenseTeam,defenseTeam:staged.defenseTeam,batterId:staged.currentBatter,
    batterSpeed:getHighSchoolMatchSimulationEntity(staged,staged.currentBatter).speed,batterCornerOffset:control.batterCornerOffset||0,
    before:{inning:staged.inning,half:staged.half,outs:staged.outs,runners:staged.runners.slice(),scores:{...staged.scores}},actors,primaryId,runners,
    launch:control.launch||{},draws:control.draws||{},appealObservation:control.appealObservation||'immediate',offerBatterRoute:control.contest==='first',
    catchRoll:Number.isFinite(control.draws?.catch)?control.draws.catch:BattedBallPhysical.deterministicUnit('g4b-catch',pa.pitchHistory.at(-1).pitch.pitchId,primaryId),
    catchInput:{physicalTruth:state.physicalTruth,opportunity:getHighSchoolDefensiveOpportunity(staged,state.physicalTruth),activeRoster:staged.rosters[staged.defenseTeam],capabilities:state.defensiveAccess.secureCapabilities,reachResult:state.defensiveAccess.reachResolution}});
  const routes=buildHighSchoolFlyRetouchRoutes(source,'pending'),situation={scenarioFamily:'flyRetouch',playerPosition:state.defenderContext.position,outs:staged.outs,runners:staged.runners,
    ballContext:{type:'flyBall'},ballDirection:source.physical.direction,responsibility:{playerRole:primaryId==='player'?'primary':'none'},forceState:{},scoreContext:{runPriority:'balanced'}};
  const classification=classifyHighSchoolMatchDefensiveOpportunity(staged,situation,routes,primaryId==='player');
  const playerAdmitted=classification.eventClassification==='playerMeaningfulDecision';applyHighSchoolMatchDefensiveDecisionDensity(staged,classification.density,playerAdmitted);
  staged.flyRetouchState={version:FlyRetouchRules.VERSION,phase:'pending',source,control:JSON.parse(JSON.stringify(control)),classification,playerAdmitted,
    resume:{simulationPhase:resume.simulationPhase||'moment_2_resolved',momentIndex:resume.momentIndex??1,currentMomentId:resume.currentMomentId||highSchoolYearOneMomentIds[1],currentDomain:resume.currentDomain||'flow'}};
  const e=publishHighSchoolFlyRetouchStage(staged);validateHighSchoolFlyRetouchState(staged);Object.assign(match,staged);return e;
}
function closeHighSchoolFlyRetouchSituation(match,route){
  let a=match.activeSituation;if(!a||a.type!=='flyRetouchDecision')return;
  a=MatchSituationLifecycle.recordDecision(a,{selectedRoute:route,decidedBy:'player'});a=MatchSituationLifecycle.beginExecution(a,{selectedRoute:route});
  a=MatchSituationLifecycle.resolveSituation(a,{reason:'sameBallStageComplete'});a=MatchSituationLifecycle.markSettled(a,{identity:match.flyRetouchState.source.identity+'|'+match.flyRetouchState.phase});
  match.lastClosedSituationSummary=MatchSituationLifecycle.createClosedSituationSummary(MatchSituationLifecycle.closeSituation(a));match.activeSituation=null;
}
function resolveHighSchoolFlyRetouchStage(match,routeId){
  validateHighSchoolFlyRetouchState(match);const current=match.flyRetouchState;if(!current||current.phase==='committed')return current?.eventRef||null;
  const staged=JSON.parse(JSON.stringify(match)),p=staged.flyRetouchState,s=p.source;
  let route=buildHighSchoolFlyRetouchRoutes(s,p.phase).find(r=>r.routeId===routeId);
  if(routeId==='flyContinueAppeal'&&p.phase==='appealWaiting'&&!staged.activeSituation){const index=p.receipt.appeals.length,plan=p.control.appealSequence?.[index]||(index===0?p.control.appeal:null);
    const runner=plan?.origin===0?s.batterId:s.runners.find(r=>r.origin===plan?.origin)?.id;
    route=plan?{runnerId:runner,base:plan.base,reason:plan.reason,intent:plan.intent!==false}:{close:true};
  }
  if(!route)throw Error('FLY_RETOUCH_ILLEGAL_ROUTE');closeHighSchoolFlyRetouchSituation(staged,routeId);
  if(p.phase==='pending'){
    const sample=s.catchRoll;
    const secure=resolveHighSchoolCanonicalSecure(staged,staged.flyBallCatchState,sample);
    p.receipt=FlyRetouchRules.execute(s,secure,route);p.phase=p.receipt.phase;
    if(p.phase==='ready')commitHighSchoolFlyRetouch(staged);
    else publishHighSchoolFlyRetouchStage(staged);
  }else if(p.phase==='appealWaiting'){
    p.receipt=FlyRetouchRules.appeal(p.receipt,route.close||routeId==='flyCloseAppeal'?{close:true}:route);p.phase=p.receipt.phase;
    if(p.phase==='ready')commitHighSchoolFlyRetouch(staged);else publishHighSchoolFlyRetouchStage(staged);
  }
  validateHighSchoolFlyRetouchState(staged);Object.assign(match,staged);return match.flyRetouchState;
}
function advanceHighSchoolFlyRetouch(match){
  const p=match.flyRetouchState;if(p?.phase==='committed'&&p.foulContinuation)return advanceHighSchoolFlyFoulContinuation(match);
  if(!p||p.phase!=='pending'||match.activeSituation)return null;
  const source=p.source,base=p.control.contest,runner=source.runners.find(r=>['second','third','home'][r.origin-1]===base);
  return resolveHighSchoolFlyRetouchStage(match,base==='first'&&source.offerBatterRoute?'flyToFirst':runner?'flyTo'+['First','Second','Third','Home'][runner.origin]:'flyHold');
}
function commitHighSchoolFlyRetouch(match){
  const p=match.flyRetouchState,r=FlyRetouchRules.finalize(p.receipt),s=p.source;p.receipt=r;
  const before=s.before;
  if(r.ball.ballState==='dead'){
    const pa=JSON.parse(JSON.stringify(match.ordinaryDefensivePlateAppearanceState)),last=pa.pitchHistory.at(-1),countBefore={balls:last.countBefore.balls,strikes:last.countBefore.strikes};
    last.pitchResult='foul';last.countAfter={balls:countBefore.balls,strikes:Math.min(2,countBefore.strikes+1)};last.paResult='';last.ballState='dead';last.runnersReturn=true;
    pa.balls=last.countAfter.balls;pa.strikes=last.countAfter.strikes;pa.completed=false;pa.result='';pa.resultApplied=false;pa.awaitingDefense=false;pa.pendingPitch=null;pa.battedBallPhysicalTruth=null;pa.officialBallInPlayOutcome=null;
    match.ordinaryDefensivePlateAppearanceState=OffensivePlateApproach.createPlateAppearanceState(pa);
    const event=recordHighSchoolMatchSimulationEvent(match,{type:'pitchCountResolved',pitchEvent:last,paIdentity:s.paIdentity,pitchIdentity:s.pitch.pitchId,
      flyRetouchIdentity:s.identity,flyRetouchReceipt:r,inning:s.inning,half:s.half,offenseTeam:s.offenseTeam,batterId:s.batterId,countBefore,countAfter:last.countAfter,ballState:'dead',
      assignment:'飛球未接住，依球的落地位置判界外死球；跑者回原壘，同打者繼續。'});
    p.eventRef=getHighSchoolCountEventRef(match,event);p.phase='committed';p.foulContinuation=true;
  }else{
    match.outs=r.outsAfter;match.runners=r.runnersAfter.slice();match.scores={...before.scores};
    const third={outsBefore:before.outs,outsAfter:r.outsAfter,thirdOutType:r.selectedThirdOut?.outType||'none',thirdRetirement:r.selectedThirdOut,orderedRetirements:r.officialRetirements,
      settlementReady:true,timingStatus:'resolved',unresolvedScoringRunnerIds:[],halfInningEnded:r.outsAfter===3,scoringAllowed:!['force','batterRunnerBeforeFirst','caughtBallOut'].includes(r.selectedThirdOut?.outType),
      legalScoringRunnerIds:r.scoringRunnerIds,invalidatedScoringRunnerIds:r.scoringAttempts.filter(a=>!a.legal).map(a=>a.runnerId),basesBefore:before.runners,basesAfter:r.runnersAfter,
      strandedRunnerIds:r.outsAfter===3?before.runners.filter(id=>id&&!r.officialRetirements.some(o=>o.runnerId===id)&&!r.scoringRunnerIds.includes(id)):[],halfInningTransition:r.outsAfter===3?'pending':'none',
      appealWindowClosed:true,favorableFourthOut:r.favorableFourthOut,scoringReasons:r.scoringAttempts};
    if(third.halfInningEnded)match.pendingHalfInningTermination=third;
    for(const id of r.scoringRunnerIds){const at=r.scoringAttempts.find(a=>a.runnerId===id).homeAt;
      scoreHighSchoolMatchRunner(match,id,s.offenseTeam,FlyRetouchRules.VERSION,{outsOverride:s.before.outs+r.officialRetirements.filter(o=>o.order<at).length,presentationImportance:'hidden'});}
    const after={inning:s.inning,half:s.half,outs:match.outs,runners:match.runners.slice(),scores:{...match.scores}},result=r.officialRetirements.some(o=>o.runnerId===s.batterId)?'out':'single';
    recordHighSchoolMatchPlateAppearanceEvidence(match,s.batterId,result,r.scoringRunnerIds.length);
    const pa=recordHighSchoolMatchSimulationEvent(match,{type:'plateAppearance',presentationImportance:'hidden',flyRetouchIdentity:s.identity,flyRetouchReceipt:r,
      paIdentity:s.paIdentity,physicalIdentity:s.physical.identity,physicalTruth:s.physical,pitcherId:s.actors.find(a=>a.position==='P').id,
      inning:s.inning,half:s.half,offenseTeam:s.offenseTeam,batterId:s.batterId,result,before,after,runnerChanges:r.runnerChanges,scoringRunnerIds:r.scoringRunnerIds,thirdOutResolution:third,runsBattedIn:0});
    advanceHighSchoolMatchBattingOrder(match,s.offenseTeam);
    const event=recordHighSchoolMatchSimulationEvent(match,{type:'defensivePlay',flyRetouchIdentity:s.identity,physicalIdentity:s.physical.identity,paIdentity:s.paIdentity,
      flyRetouchReceipt:r,inning:s.inning,half:s.half,offenseTeam:s.offenseTeam,batterId:s.batterId,before,after,
      actionFacts:r.actionFacts,defensiveAttribution:r.defensiveAttribution,thirdOutResolution:third,outsCreated:r.officialRetirements.length,
      eventClassification:s.primaryId==='player'?p.classification.eventClassification:'ordinaryPlay',fielderId:s.primaryId,playerPosition:s.actors.find(a=>a.id===s.primaryId).position,
      assignment:(r.ball.caught?'合法接殺。':'原界內飛球落地，同球續行完成。')+(r.favorableFourthOut?'守方選擇有利第四出局作為第三出局。':'')+'本球申訴窗口關閉，計入 '+r.scoringRunnerIds.length+' 分。'});
    p.eventRef=getHighSchoolCountEventRef(match,event);p.paEventRef=getHighSchoolCountEventRef(match,pa);p.phase='committed';
    match.ordinaryDefensivePlateAppearanceState=OffensivePlateApproach.markResultApplied({...match.ordinaryDefensivePlateAppearanceState,result,completed:true});
  }
  match.flyBallCatchState=BattedBallFlyBallDefense.normalizeFlyBallCatchState({...match.flyBallCatchState,settlementApplied:true,flyRetouchIdentity:s.identity});
  match.activeSituation=null;Object.assign(match,p.resume);match.currentDomain='flow';syncHighSchoolMatchPlayerRunnerLocation(match);
  match.currentAssignment='本球裁決完成，依正式出局、得分與下一棒繼續。';
}
function advanceHighSchoolFlyFoulContinuation(match){
  validateHighSchoolFlyRetouchState(match);const staged=JSON.parse(JSON.stringify(match)),p=staged.flyRetouchState;
  const before={inning:staged.inning,half:staged.half,outs:staged.outs,runners:staged.runners.slice(),scores:{...staged.scores}},batter=getHighSchoolMatchSimulationEntity(staged,staged.currentBatter);
  const old=staged.ordinaryDefensivePlateAppearanceState;if(old.resultApplied||old.completed||old.paIdentity!==p.source.paIdentity||old.batterId!==staged.currentBatter)throw Error('FLY_FOUL_CONTINUATION_SOURCE');
  const state=OffensivePlateApproach.createPlateAppearanceState({...old,context:{...old.context,inning:staged.inning,half:staged.half,outs:staged.outs,runners:staged.runners.slice(),scores:{...staged.scores},pitcherId:getCurrentHighSchoolMatchDefender(staged,staged.defenseTeam,'P').id,thirdStrikeCatcher:captureHighSchoolThirdStrikeCatcher(staged)}});
  // Versioned NPC continuation policy: retain this PA and take each newly
  // generated pitch. Never sample a compressed replacement PA for the foul.
  const x=OffensivePlateApproach.resolveNextPitch(state,{batting:batter.contact||5,power:batter.power||5,observe:batter.discipline||5,ballSense:batter.discipline||5,baseballIQ:batter.decision||5},{decisionRoute:'take',recognitionRoll:0});
  staged.ordinaryDefensivePlateAppearanceState=JSON.parse(JSON.stringify(x.state));
  const pitch=recordHighSchoolMatchSimulationEvent(staged,{type:'pitchCountResolved',paIdentity:state.paIdentity,pitchIdentity:x.event.pitch.pitchId,countIdentity:x.event.pitch.pitchId+'|count',
    pitcherId:x.event.pitch.pitcherId,batterId:state.batterId,inning:staged.inning,half:staged.half,pitchEvent:x.event,countBefore:x.event.countBefore,countAfter:x.event.countAfter,
    assignment:'界外後保留原打席，以正式投球 owner 產生下一球。',continuationPolicy:'fly-foul-NPC-take-v0.1'});
  if(x.state.completed){
    p.foulContinuation=false;let proof=null;
    if(x.state.result==='strikeout'){
      proof=resolveHighSchoolCapturedThirdStrikeReception(staged,x.state);
      if(!proof.execution.caught){prepareHighSchoolThirdStrikeContinuation(staged,x.state,null,'defensive');Object.assign(match,staged);return staged.simulationLog.at(-1);}
    }
    const facts=applyHighSchoolSimulatedPlateAppearance(staged,x.state.result,state.batterId,staged.offenseTeam),after={inning:staged.inning,half:staged.half,outs:staged.outs,runners:staged.runners.slice(),scores:{...staged.scores}};
    recordHighSchoolMatchPlateAppearanceEvidence(staged,state.batterId,x.state.result,0);
    const pa=recordHighSchoolMatchSimulationEvent(staged,{type:'plateAppearance',presentationImportance:'hidden',paIdentity:state.paIdentity,result:x.state.result,
      ...(proof?{thirdStrikeCatch:proof}:{}),...(p.receipt.ordinary.catchable?{foulFlyErrorSource:{eventRef:p.eventRef}}:{}),flyFoulContinuationIdentity:p.source.identity,batterId:state.batterId,offenseTeam:staged.offenseTeam,inning:staged.inning,half:staged.half,before,after,...facts,runsBattedIn:0});
    p.continuationPARef=getHighSchoolCountEventRef(staged,pa);advanceHighSchoolMatchBattingOrder(staged,staged.offenseTeam);
    staged.ordinaryDefensivePlateAppearanceState=JSON.parse(JSON.stringify(OffensivePlateApproach.markResultApplied(x.state)));
  }
  validateHighSchoolFlyRetouchState(staged);Object.assign(match,staged);return pitch;
}
