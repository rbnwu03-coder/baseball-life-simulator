// G4-C: a settled play, legal game end, and post-game settlement are separate boundaries.
function isHighSchoolGamePlayClosed(match) {
  return Boolean(match?.completed || match?.settled || match?.gameEnding
    || match?.pendingGameSettlement);
}

function assessHighSchoolGameEnding(match) {
  return MatchEndingFoundation.assess(match, {canResumeSimulation: value => MatchSituationLifecycle.canResumeSimulation(value), getEventRef: getHighSchoolCountEventRef});
}

function queueHighSchoolGameEnding(match) {
  if (match.gameEnding || match.completed) return match.gameEnding || null;
  const ending = assessHighSchoolGameEnding(match);
  if (!ending) return null;
  if (ending.omittedBottom) while (match.lineScore.home.length < match.inning) match.lineScore.home.push(null);
  if (ending.reason === 'walkOff') recordHighSchoolMatchSimulationEvent(match,
    {type:'walkOff', inning:match.inning, half:match.half, scores:match.scores, gameEnding:ending});
  match.gameEnding = ending;
  match.pendingGameSettlement = ending.reason === 'walkOff' ? 'walkOff' : 'completedHalf';
  return ending;
}

function validateHighSchoolGameEnding(match) {
  if (ProfessionalRules.isProfessional(match) && match.completed) return ProfessionalNativeBridge.validateCompletedEnding(match);
  const e = match?.gameEnding;
  if (!e) return true; // Historical schema15 games are not retroactively rewritten.
  const source = match.simulationLog.find(x => x.sequence === e.sourceSequence);
  const finals = match.simulationLog.filter(x => x.type === 'gameEnd');
  if (e.version !== 'game-ending-v0.1' || e.matchId !== match.id || e.seed !== match.simulationSeed
    || e.cursor !== match.simulationCursor || !source || getHighSchoolCountEventRef(match,source) !== e.sourceRef
    || source.inning !== e.inning || source.half !== e.half || source.after.outs !== e.outs
    || JSON.stringify(source.after.scores) !== JSON.stringify(e.scores)
    || JSON.stringify(e.scores) !== JSON.stringify(match.scores) || JSON.stringify(e.rules) !== JSON.stringify(match.rules)
    || e.ruleSetId !== match.ruleSetId || e.inning < e.rules.regulationInnings
    || e.winner !== (e.scores.home > e.scores.away ? 'home' : 'away') || e.scores.home === e.scores.away
    || (e.reason === 'walkOff' ? e.half !== '下' || e.winner !== 'home'
      : e.outs !== 3 || (e.reason === 'homeAheadAfterTop' ? e.half !== '上' || e.winner !== 'home'
        : e.reason !== 'awayAheadAfterBottom' || e.half !== '下' || e.winner !== 'away'))
    || e.omittedBottom !== (e.half === '上')
    || (e.status === 'settled' ? !match.completed || !match.settled || e.settlementCount !== 1 || finals.length !== 1
      : e.status !== 'legalEnd' || match.completed || e.settlementCount !== 0 || finals.length !== 0)) throw Error('GAME_ENDING_SOURCE_INVALID');
  return true;
}

function settleHighSchoolYearOneMatch(match, finalDecision) {
  if (ProfessionalRules.isProfessional(match)) throw Error("PROFESSIONAL_WORLD_SETTLEMENT_NOT_ADMITTED");
  if (!match || match.completed || match.settled) return false;
  const originalPlayer = player, stagedPlayer = JSON.parse(JSON.stringify(player)), staged = JSON.parse(JSON.stringify(match));
  stagedPlayer.highSchoolMatch = staged;
  if (!staged.gameEnding && !queueHighSchoolGameEnding(staged)) return false;
  validateHighSchoolGameEnding(staged);
  let result;
  // Existing settlement owners use the current Player. Give every owner the same
  // detached aggregate; exceptions restore the original aggregate without a partial commit.
  player = stagedPlayer;
  try {
    staged.runners = [null,null,null]; staged.half = '終'; staged.pendingGameSettlement = '';
    syncHighSchoolMatchPlayerRunnerLocation(staged);
    result = applyHighSchoolYearOneMatchSettlement(staged,finalDecision);
    staged.gameEnding.status = 'settled'; staged.gameEnding.settlementCount = 1;
    validateHighSchoolGameEnding(staged);
  } finally { player = originalPlayer; }
  Object.assign(match,staged);
  Object.assign(originalPlayer,stagedPlayer);
  originalPlayer.highSchoolMatch = match;
  return result;
}

// Named/compressed hit owners have an explicit base-advance policy, not invented
// touch timestamps. End non-HR scoring at the winning runner, keeping the source result.
function limitHighSchoolWalkOffScoring(match, result, resolution, runnersBefore) {
  if (match.half !== '下' || match.inning < (match.rules?.regulationInnings || match.regulationInnings)
    || result === 'homeRun' || !resolution.legalScoringRunnerIds.length) return resolution;
  const needed = match.scores.away - match.scores.home + 1;
  if (needed <= 0 || resolution.legalScoringRunnerIds.length < needed) return resolution;
  const ordered = resolution.legalScoringRunnerIds.slice().sort((a,b) => runnersBefore.indexOf(b)-runnersBefore.indexOf(a));
  const legal = ordered.slice(0,needed), winning = legal.at(-1);
  const minimumBases = 3-runnersBefore.indexOf(winning);
  const sourceBatterBases={single:1,double:2,triple:3}[result] || null;
  const batterBases=sourceBatterBases?Math.min(sourceBatterBases,minimumBases):null;
  let basesAfter=resolution.basesAfter;
  if(batterBases){
    basesAfter=[null,null,null];
    for(let i=0;i<runnersBefore.length;i++){
      const runner=runnersBefore[i];if(!runner||legal.includes(runner))continue;
      const to=i+batterBases;if(to>=3)throw Error('WALK_OFF_TRAILING_RUNNER_SOURCE');
      basesAfter[to]=runner;
    }
    basesAfter[batterBases-1]=match.currentBatter;
  }
  return {...resolution,basesAfter,legalScoringRunnerIds:legal,
    walkOffScoring:{version:'walk-off-named-advance-v0.1',sourceResult:result,winningRunnerId:winning,
      winningRunnerFrom:runnersBefore.indexOf(winning)+1,winningRunnerAdvance:minimumBases,
      batterBases,sourceBatterBases,
      stoppedScoringRunnerIds:ordered.slice(needed),ruleRef:'7.7.6.3;16.4'}};
}

function prepareHighSchoolCompressedPlateAppearance(match, sample) {
  if (isHighSchoolGamePlayClosed(match) || match.outs >= 3) return null;
  if (match.pendingCompressedPlateAppearance) return match.pendingCompressedPlateAppearance;
  const actor = getHighSchoolMatchLineupBatter(match,match.offenseTeam);
  if (!actor || actor.id === 'player') return null;
  const value = sample === undefined ? nextHighSchoolMatchSimulationRandom(match) : Number(sample);
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw Error('COMPRESSED_SAMPLE_INVALID');
  const source = {matchId:match.id,seed:match.simulationSeed,cursor:match.simulationCursor,
    inning:match.inning,half:match.half,outs:match.outs,runners:match.runners.slice(),scores:{...match.scores},
    batterId:actor.id,order:match.battingOrderIndex[match.offenseTeam],sample:value,rosterDigest:PitchPALifecycle.hash(match.rosters),rules:JSON.parse(JSON.stringify(match.rules))};
  match.pendingCompressedPlateAppearance = {version:'pending-compressed-pa-v0.1',source,digest:PitchPALifecycle.hash(source)};
  return match.pendingCompressedPlateAppearance;
}

function consumeHighSchoolCompressedPlateAppearance(match) {
  const p=match.pendingCompressedPlateAppearance;
  if(!p || isHighSchoolGamePlayClosed(match)) return null;
  const s=p.source;
  if(p.digest!==PitchPALifecycle.hash(s)||s.matchId!==match.id||s.seed!==match.simulationSeed||s.cursor!==match.simulationCursor
    || s.inning!==match.inning||s.half!==match.half||s.outs!==match.outs||s.batterId!==match.currentBatter
    || JSON.stringify(s.runners)!==JSON.stringify(match.runners)||JSON.stringify(s.scores)!==JSON.stringify(match.scores)
    ||s.order!==match.battingOrderIndex[match.offenseTeam]||s.rosterDigest!==PitchPALifecycle.hash(match.rosters)
    ||JSON.stringify(s.rules)!==JSON.stringify(match.rules))throw Error('COMPRESSED_PENDING_SOURCE_INVALID');
  const staged=JSON.parse(JSON.stringify(match));staged.pendingCompressedPlateAppearance=null;
  const r=resolveSimulatedHighSchoolPlateAppearance(staged,()=>s.sample);
  if(!r)throw Error('COMPRESSED_PENDING_NOT_CONSUMED');
  Object.assign(match,staged);return r;
}

function advanceHighSchoolBodyContactPitch(match) {
  const p=match.bodyContactPitchState;
  if(!p||p.status!=='pending'||isHighSchoolGamePlayClosed(match))return null;
  const staged=JSON.parse(JSON.stringify(match)),s=staged.bodyContactPitchState;
  if(s.digest!==PitchPALifecycle.hash(s.source)||s.source.matchId!==match.id||s.source.seed!==match.simulationSeed
    ||s.source.cursor!==match.simulationCursor||s.pa.paIdentity!==s.source.paIdentity||s.pa.batterId!==match.currentBatter
    ||JSON.stringify(s.source.before)!==JSON.stringify({inning:match.inning,half:match.half,outs:match.outs,runners:match.runners,scores:match.scores})
    ||JSON.stringify(s.pa.pendingPitch)!==JSON.stringify(s.source.pitch))throw Error('BODY_CONTACT_STALE_SOURCE');
  const batter=getHighSchoolMatchSimulationEntity(staged,staged.currentBatter),cap=getOffensiveSimulationCapability(batter);
  const r=OffensivePlateApproach.resolveNextPitch(s.pa,{batting:cap.contact,power:cap.power},{decisionRoute:s.source.route,recognitionRoll:0});
  if(!r.event)throw Error('BODY_CONTACT_NO_ORIGINAL_PITCH');
  const before=s.source.before;
  recordHighSchoolMatchSimulationEvent(staged,{type:'pitchCountResolved',paIdentity:s.pa.paIdentity,pitchIdentity:r.event.pitch.pitchId,
    pitchEvent:r.event,countBefore:r.event.countBefore,countAfter:r.event.countAfter,ballState:r.event.ballState,
    inning:staged.inning,half:staged.half,offenseTeam:staged.offenseTeam,batterId:staged.currentBatter});
  s.status='resolved';s.pitchEvent=r.event;
  if(r.state.result==='hitByPitch'){
    const facts=applyHighSchoolSimulatedPlateAppearance(staged,'hitByPitch',staged.currentBatter,staged.offenseTeam);
    const pa=recordHighSchoolMatchSimulationEvent(staged,{type:'plateAppearance',result:'hitByPitch',paIdentity:s.pa.paIdentity,
      inning:staged.inning,half:staged.half,offenseTeam:staged.offenseTeam,batterId:staged.currentBatter,
      before,after:{outs:staged.outs,runners:staged.runners.slice(),scores:{...staged.scores}},...facts,
      bodyContactPitch:r.event,runsBattedIn:facts.scoringRunnerIds.length});
    s.paEventRef=getHighSchoolCountEventRef(staged,pa);advanceHighSchoolMatchBattingOrder(staged,staged.offenseTeam);
  }
  Object.assign(match,staged);return r.event;
}

function prepareHighSchoolBodyContactPitch(match,options={}) {
  if(isHighSchoolGamePlayClosed(match)||match.bodyContactPitchState?.status==='pending')return null;
  const batter=getHighSchoolMatchLineupBatter(match,match.offenseTeam);
  const pa=OffensivePlateApproach.createPlateAppearanceState({matchId:match.id,paIdentity:match.id+'|'+match.inning+'|'+match.half+'|'+match.currentBatter+'|body-contact',batterId:batter.id,
    context:{inning:match.inning,half:match.half,outs:match.outs,runners:match.runners,scores:match.scores,pitcherId:getCurrentHighSchoolMatchDefender(match,match.defenseTeam,'P').id}});
  const pending=OffensivePlateApproach.prepareNextPitch(pa,options.pitch);
  if(!pending.pendingPitch.bodyContact)throw Error('BODY_CONTACT_PITCH_REQUIRED');
  const source={matchId:match.id,seed:match.simulationSeed,cursor:match.simulationCursor,paIdentity:pa.paIdentity,route:options.route||'take',pitch:JSON.parse(JSON.stringify(pending.pendingPitch)),
    before:{inning:match.inning,half:match.half,outs:match.outs,runners:match.runners.slice(),scores:{...match.scores}}};
  match.bodyContactPitchState={status:'pending',source,digest:PitchPALifecycle.hash(source),pa:pending};return match.bodyContactPitchState;
}

// Professional completion consumes the same native legalEnd and common gameEnd/finalizer. No World/Player settlement.
function completeProfessionalNativeMatch(match){
  ProfessionalNativeBridge.assertTicket(match);
  if(!ProfessionalRules.isProfessional(match))throw Error('PROFESSIONAL_MATCH_REQUIRED');
  validateHighSchoolGameEnding(match);
  if(match.completed||match.gameEnding?.status!=='legalEnd')throw Error('NATIVE_LEGAL_END_REQUIRED');
  NativeMatchCloseout.markComplete(match);match.currentDomain='complete';match.simulationPhase='complete';match.settled=false;match.pendingGameSettlement='';
  NativeMatchCloseout.recordAndFinalize(match,recordHighSchoolMatchSimulationEvent,m=>MatchGameRecord.finalizeGameRecord(m.gameRecord,{professionalSource:m.professionalSource,professionalEnding:JSON.parse(JSON.stringify(m.gameEnding)),omittedBottom:m.gameEnding.omittedBottom,inningsPlayed:m.inning}));
  match.gameEnding.status='completed';match.worldSettlement='WORLD_RESULT_SETTLEMENT_NOT_IMPLEMENTED';
  validateHighSchoolGameEnding(match);return true;
}
function inspectProfessionalNativeAfterPA(match){
  let ending;try{ending=assessHighSchoolGameEnding(match);}catch(error){if(error.code!=='EXTRA_OR_TIE_POLICY_UNRESOLVED')throw error;match.endingBlocker=error.code;return;}
  if(ending?.reason==='walkOff'){queueHighSchoolGameEnding(match);completeProfessionalNativeMatch(match);}
}
