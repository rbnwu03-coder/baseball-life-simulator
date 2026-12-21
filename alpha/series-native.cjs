'use strict';

const path = require('node:path');
const {baseline, candidate, random} = require('./series-roster.cjs');
const native = file => require(path.join(baseline, 'engine', file));
const OPA = native('offensive-plate-approach.js');
const Tactical = native('pitcher-catcher-tactical-integration.js');
const Sequencing = native('pitch-sequencing.js');
const Fielding = require('./series-defense.cjs');
const Force = native('force-advancement.js');
const AI = native('ai-plate-appearance-outcome.js');
const Record = native('match-game-record.js');
const Scoring = native('official-scoring.js');
const Ending = native('match-ending-foundation.js');
const Rules = native('professional-rules.js');
const repertoireTemplate = require(path.join(candidate,'repertoire-runtime/approval.json'));
const types = Object.freeze(repertoireTemplate.pitches.filter(p=>p.mastered && p.available).map(p=>p.typeId));
// This exhibition fixture extends the same two offerings across the three innings.
// The old single-PA approval and its original scope stay in the classic session.
const repertoire = Object.freeze({scope:'innings-7-9-exhibition',pitcherId:'pitcher',
  profile:repertoireTemplate.sourceEntryId,template:repertoireTemplate.artifactRef,types});
const zones = ['high','middle','low'].flatMap(row => ['inside','middle','away'].map(col => row+'-'+col));
const clip = n => Math.max(0, Math.min(.999999, n));
const sample = OPA.deterministicUnit;
const frame = m => ({outs:m.outs,runners:[...m.runners],scores:{...m.scores}});
const side = m => m.half === '上' ? 'away' : 'home';
const defenseSide = m => m.half === '上' ? 'home' : 'away';
const batter = m => m.rosters[side(m)].lineup[m.order[side(m)]];
const fielders = m => m.rosters[defenseSide(m)].lineup;
const pitcher = m => fielders(m).find(p => p.position === 'P');
const stance = (b,p) => b.handedness.bats === 'S'
  ? ((p.handedness?.throws || p.throws || 'R') === 'R' ? 'L' : 'R')
  : b.handedness.bats;
const paId = m => m.id+'|pa-'+m.paCount+'|'+batter(m).id+'|'+pitcher(m).id;
function repertoireForPitcher(p) {
  if(Array.isArray(p?.repertoire) && p.repertoire.length) return Object.freeze([...new Set(p.repertoire)].filter(v=>types.includes(v)));
  if(p?.id==='pitcher') return types;
  return Object.freeze([]);
}

function append(m, event) {
  const sequence = m.simulationLog.length;
  const row = {...event, sequence, inning:m.inning, half:m.half, eventId:[m.id,m.inning,m.half,sequence].join('|')};
  if (row.type === 'run') {
    const chargedPitcher = pitcher(m);
    if (!chargedPitcher || (row.pitcherId && row.pitcherId !== chargedPitcher.id)) {
      throw Error('SERIES_RUN_PITCHER_CONTEXT_MISMATCH');
    }
    row.pitcherId = chargedPitcher.id;
  }
  m.simulationLog.push(row);
  const applied = Record.recordEvent(m.gameRecord, row, {rosters:m.rosters});
  if (applied.status !== 'applied') throw Error('SERIES_EVENT_NOT_APPLIED');
  return row;
}

// Reuse the regulation owner's runner, third-out and walk-off settlement. In this
// private instance runs append to the series record, and runner identity is the
// professional catcher's stable fixture id. No UI or career object enters it.
const vm = require(path.join(candidate,'bip-flow-runtime/engine.cjs')).createEngine().context;
vm.recordHighSchoolMatchSimulationEvent = append;
vm.ProfessionalNativeBridge = {...vm.ProfessionalNativeBridge,
  syncRunner(m) { m.protagonistRunnerLocation = m.runners.indexOf('catcher'); }};

function createMatch(id, seed, rosters, identity={}) {
  const starter=rosters[identity.homeTeamId==='tides'?'home':identity.awayTeamId==='tides'?'away':Object.keys(rosters).find(s=>rosters[s].lineup.some(p=>p.teamId==='tides'))]?.lineup.find(p=>p.position==='P');
  return {id, simulationSeed:seed, simulationCursor:0, matchContext:{matchOrigin:'professionalSeason'},
    ruleSetId:'bhp-regulation-nine', rules:Rules.DEFINITION, regulationInnings:9, rosters,
    inning:1,half:'上',outs:0,runners:[null,null,null],scores:{home:0,away:0},lineScore:{home:[],away:[]},
    order:{home:0,away:0},paCount:0,pa:null, sequenceHistory:[], lastPitch:null,simulationLog:[],
    gameRecord:Record.createGameRecord({gameId:id,homeTeamId:identity.homeTeamId||'tides',awayTeamId:identity.awayTeamId||'hawks',inningsScheduled:9,rosters}),
    exhibition:{regulationTie:'draw',repertoire:repertoireForPitcher(pitcher({rosters,inning:1,half:'上',outs:0,runners:[null,null,null],scores:{home:0,away:0},lineScore:{home:[],away:[]},order:{home:0,away:0},paCount:0,pa:null,sequenceHistory:[],lastPitch:null,simulationLog:[],gameRecord:null,exhibition:{}}))},
    completed:false,playerTeamId:identity.playerTeamId||'tides',scheduleContext:identity.scheduleContext||null,
    pitchingParticipants:starter?[{id:starter.id,name:starter.name,teamId:starter.teamId,role:starter.role||'starter',appearance:'starter'}]:[]};
}
function compressed(m) {
  const b=batter(m), p=pitcher(m), identity=paId(m);
  const outcome = AI.resolveCompressedPlateAppearanceOutcome({identity, sample:sample(identity,'compressed'),
    batter:{contact:b.roster.contact,power:b.roster.power,discipline:b.traits.discipline/2},
    pitcher:{pitchingQuality:p.pitchingProfile.effectiveness,decision:p.skills.baseballIQ/2,control:p.pitchingProfile.control},
    context:{outs:m.outs,hasRunner:m.runners.some(Boolean),offenseTrailing:m.scores[side(m)]<m.scores[defenseSide(m)]}});
  settle(m,outcome.result,{mode:'compressed',authority:outcome.authority});
}
function doublePlay(m, b) {
  const chain = Force.buildInitialLiveBallForceChain({runners:m.runners,batterRunnerId:b.id});
  const play = Force.settleForceAdvancement({forceChain:chain,route:'doublePlay',resultCode:'twoOuts'});
  const terminal = vm.resolveHighSchoolThirdOutIntegrity({outsBefore:m.outs,runnersBefore:m.runners,
    proposedRunnersAfter:play.runnersAfter,orderedRetirements:play.retirements,
    scoringAttempts:play.scoringRunnerIds.map(runnerId=>({runnerId,timing:'beforeThirdOut'}))});
  m.outs=terminal.outsAfter; m.runners=[...terminal.basesAfter];
  for(const id of terminal.legalScoringRunnerIds) vm.scoreHighSchoolMatchRunner(m,id,side(m),'doublePlay');
  return {thirdOutResolution:terminal,runnerChanges:play.runnerChanges,scoringRunnerIds:terminal.legalScoringRunnerIds};
}
function settle(m, result, detail) {
  if (!AI.RESULTS.includes(result) && result!=='doublePlay') throw Error('SERIES_UNSUPPORTED_RESULT');
  const b=batter(m), p=pitcher(m), before=frame(m);
  m.currentBatter=b.id;
  const resolution=result==='doublePlay'?doublePlay(m,b):
    vm.applyHighSchoolSimulatedPlateAppearance(m,result,b.id,side(m),['catch','airOut'].includes(detail.defense?.kind)?'caughtBallOut':null);
  const pa=append(m,{type:'plateAppearance',paId:paId(m),batterId:b.id,pitcherId:p.id,offenseTeam:side(m),
    result:result==='doublePlay'?'out':result,before,after:frame(m),...resolution,
    runsBattedIn:result==='doublePlay'?0:resolution.scoringRunnerIds.length,...detail});
  Fielding.record(m,pa,append);
  m.order[side(m)]=(m.order[side(m)]+1)%9; m.paCount++; m.pa=null;
  const tiedEnd=m.inning===9 && m.half==='下' && m.outs===3 && m.scores.home===m.scores.away;
  // The exhibition has an explicit nine-inning draw. League tie policy stays open.
  const ending=tiedEnd?{reason:'exhibitionDraw',omittedBottom:false}:Ending.assess(m,{getEventRef:(_,e)=>e.eventId});
  if (m.outs===3) append(m,{type:'halfInningEnd',offenseTeam:side(m),scores:{...m.scores}});
  if (ending) {
    m.completed=true; m.ending=ending.reason;
    append(m,{type:'gameEnd',reason:m.ending,scores:{...m.scores}});
    Scoring.apply(m);
    Record.finalizeGameRecord(m.gameRecord,{inningsPlayed:m.inning,omittedBottom:ending.omittedBottom});
    Scoring.validate(m);
  } else if (m.outs===3) {
    m.outs=0; m.runners=[null,null,null]; m.pendingHalfInningTermination=null;
    if(m.half==='下') m.inning++;
    m.half=m.half==='上'?'下':'上';
  }
}
function autoCall(m) {
  const pa=m.pa, label=paId(m)+'|'+(pa?.pitchNumber||0);
  const allowed=repertoireForPitcher(pitcher(m));
  return {type:allowed[Math.floor(sample(label,'auto-type')*allowed.length)],
    zone:zones[Math.floor(sample(label,'auto-zone')*zones.length)],
    intent:sample(label,'auto-intent')<((pa?.balls||0)===3?.23:pa?.strikes===2?.78:.44)?'expand':'challenge'};
}
function pitch(m, call, mode) {
  const active=pitcher(m);
  const allowed=repertoireForPitcher(active);
  const playerOffenseSide=m.playerTeamId===m.rosters.away.lineup[0]?.teamId?'away':'home';
  if(m.completed || side(m)===playerOffenseSide || !allowed.includes(call?.type) || !zones.includes(call.zone) ||
    !['challenge','expand'].includes(call.intent)) throw Error('SERIES_ILLEGAL_CALL');
  const b=batter(m), p=active, bats=stance(b,p);
  if(!p.repertoire && p.id==='pitcher' && p.profile!==repertoire.profile)throw Error('SERIES_PITCHER_REPERTOIRE_MISMATCH');
  const context={bats,pitcherId:p.id,outs:m.outs,hasRunner:m.runners.some(Boolean),scoringPosition:m.runners.slice(1).some(Boolean),
    highLeverage:m.inning>=7 && Math.abs(m.scores.away-m.scores.home)<=2};
  let pa=m.pa || OPA.createPlateAppearanceState({paIdentity:paId(m),batterId:b.id,context,approach:'balancedAttack'});
  // Candidate v1 uses only observations committed before this delivery.
  const last=m.simulationLog.findLast(e=>e.type==='pitch' && e.batterId===b.id);
  const pressure=context.scoringPosition && m.outs<2 && m.scores.away<=m.scores.home;
  const approach=pa.strikes===2 && pa.balls<3?'compactContact':
    pa.balls===3 || (last?.pitchResult==='ball' && b.traits.discipline>=10)?'patientSelection':
    b.roster.power>=7 || (pressure && b.roster.power>=6)?'aggressiveEarlySwing':
    b.traits.discipline>=11?'patientSelection':'balancedAttack';
  pa={...pa,...OPA.normalizeApproachPackage(approach)};
  const draws=random(OPA.stableHash(pa.paIdentity+'|pitch-'+(pa.pitchNumber+1)+'|series-execution'));
  const realizationRoll=draws(),bandRoll=draws(),velocityRoll=draws();
  const runtime=Sequencing.createPitcherRuntimeState({control:p.skills.control});
  const tactical=Tactical.createTacticalPitchDecision({paIdentity:pa.paIdentity,pitchIndex:pa.pitchNumber+1,
    balls:pa.balls,strikes:pa.strikes,context,sequenceHistory:m.sequenceHistory,pitcherRuntime:runtime,intentOverride:call.intent,
    recentPitchClasses:m.sequenceHistory.map(f=>f.actualPitchClass),realizationRoll});
  const [vertical,horizontal]=call.zone.split('-');
  // The corner is still an aiming direction. An expand call there can start in
  // the chase band; the same native control draw can bring it back into the zone.
  const chase=call.intent==='expand' && (horizontal!=='middle'||vertical!=='middle') &&
    bandRoll < (pa.strikes===2?.78:.58);
  const decision=chase?Sequencing.createPitchDecision({paIdentity:pa.paIdentity,pitchNumber:pa.pitchNumber+1,
    pitcherRuntime:runtime,frozenDistribution:tactical.acceptedDistribution,intendedPitchClassOverride:'chasePitch',realizationRoll}):tactical.pitchDecision;
  const actual=decision.actualPitchClass, intended=decision.intendedPitchClass;
  const zoneIntent=['clearBall','chasePitch'].includes(intended)?'chase':intended==='edgeStrike'?'edge':'strike';
  const targetIntent={vertical,horizontal,zoneIntent,frame:'batterRelative'};
  const location=OPA.resolvePitchLocation({targetIntent,intendedPitchClass:intended,controlRealization:decision.controlRealization,bats});
  const region=OPA.decodePitchLocation(location.location), profile=OPA.PITCH_CLASS_PROFILES[actual];
  // Coarse location coupling in fixture units. Observed contact and velocity remain outputs.
  const center=region.vertical==='middle' && region.horizontal==='middle';
  const raw=OPA.generatePitchOpportunity(pa,{pitchLocationClass:actual,intendedPitchClass:intended,targetIntent,
    controlRealization:decision.controlRealization,pitchType:call.type, generatorAuthority:'series-tactical-realization',
    velocity:OPA.getPitchVelocityBaseline(call.type)+(p.pitchingProfile.stuff-5)*.45+(velocityRoll-.5)*5,
    attackability:clip(profile.attackability+(center?.09:-.04)),pitchQuality:decision.controlRealization.realizationDistance?'competitive':'high'});
  const abilities={...b.skills,...b.traits,power:Math.min(20,b.roster.power*2),bats};
  let defense=null;
  const result=OPA.resolveNextPitch({...pa,pendingPitch:raw},abilities,{recognitionRoll:draws(),decisionRoll:draws(),
    contactRoll:draws(),foulRoll:draws(),physicalOutcomeResolver:({physicalTruth:t})=>{
    defense=Fielding.resolve(m,t,b);
    return {result:defense.result,caught:defense.kind==='catch',authority:'fixture-fielding-physical-mapping'};
  }});
  const event=result.event;
  const feedback=Tactical.recordPitchTacticalFeedback(tactical,event);
  m.sequenceHistory=[...m.sequenceHistory,feedback].slice(-6);
  const row=append(m,{type:'pitch',paId:pa.paIdentity,mode,batterId:b.id,pitcherId:p.id,bats,
    candidateApproach:{version:1,approach,previousEvent:last?.eventId||null},
    number:event.pitchNumber,requested:{...call},accepted:{...call,pitchClass:intended},
    actual:{type:raw.pitchType,location:raw.location,region,velocity:raw.velocity,pitchClass:actual},
    action:event.action,pitchResult:event.pitchResult,beforeCount:event.countBefore,afterCount:event.countAfter,defense});
  m.simulationCursor++; m.lastPitch=row; m.pa=result.state;
  if(result.state.completed) {
    const outcome=defense?.kind==='doublePlay'?'doublePlay':result.state.result;
    settle(m,outcome,{mode:'detailed',defense,terminalPitchId:row.eventId});
  }
  return row;
}
function substitutePitcher(m, spec) {
  if(m.completed) throw Error('SERIES_SUBSTITUTION_AFTER_COMPLETION');
  if(m.pa) throw Error('SERIES_SUBSTITUTION_MID_PA');
  if(m.runners.some(Boolean)) throw Error('SERIES_RUNNER_INHERITANCE_BLOCKED');
  if(!spec || spec.teamId!=='tides') throw Error('SERIES_ILLEGAL_PITCHER');
  const retired=new Set((m.pitchingChanges||[]).map(change=>change.previousPitcherId));
  if(retired.has(spec.id)) throw Error('SERIES_PITCHER_REENTRY_FORBIDDEN');
  const defense=defenseSide(m);
  const tidesSide=Object.keys(m.rosters).find(s=>m.rosters[s].lineup.some(p=>p.teamId==='tides'&&p.position==='P'));
  if(defense!==tidesSide) throw Error('SERIES_PITCHER_CHANGE_NOT_DEFENSIVE_WINDOW');
  const lineup=m.rosters[defense].lineup;
  const current=lineup.find(p=>p.position==='P');
  if(!current) throw Error('SERIES_PITCHER_PARTICIPANT_MISSING');
  if(current.id===spec.id) throw Error('SERIES_PITCHER_ALREADY_ACTIVE');
  const previousPitcherId=current.id;
  const inherited=[...m.runners];
  const before=frame(m);
  const replacement={...current,
    id:spec.id,name:spec.name,role:spec.role,throws:spec.throws,
    handedness:{bats:current.handedness?.bats||'R',throws:spec.throws},
    repertoire:[...spec.types],profile:spec.profile,
    skills:{...current.skills,control:spec.id==='tides_young'?10:(spec.id==='tides_reliever'?14:12),
      baseballIQ:spec.id==='tides_reliever'?15:13},
    pitchingProfile:{...current.pitchingProfile,
      control:spec.id==='tides_young'?10:(spec.id==='tides_reliever'?14:12),
      stuff:spec.id==='tides_reliever'?16:(spec.id==='tides_young'?14:12)}};
  m.pitchingParticipants=m.pitchingParticipants||[{...current,appearance:'starter'}];
  m.pitchingParticipants.push({...replacement,appearance:'relief'});
  const index=lineup.indexOf(current);
  lineup[index]=replacement;
  m.sequenceHistory=[];
  m.pitchingChanges=m.pitchingChanges||[];
  const change={type:'positionChange',inning:m.inning,half:m.half,
    team:'tides',role:'substitute',playerId:spec.id,playerPosition:'P',
    previousPitcherId,newPitcherId:spec.id,
    inheritedRunners:inherited.map((id,i)=>id?{runnerId:id,base:i+1}:null).filter(Boolean),
    responsibility:'unknown',before,after:frame(m)};
  const row=append(m,{...change,sequence:m.simulationLog.length});
  change.eventId=row.eventId;
  change.sequence=row.sequence;
  m.pitchingChanges.push(change);
  return change;
}
function beforePitcherId(m,newId){
  const old=m.simulationLog.findLast(e=>e.type==='positionChange'&&e.newPitcherId!==newId);
  return old?.newPitcherId||m.pitchingChanges?.at(-1)?.previousPitcherId||'pitcher';
}
module.exports={types,zones,createMatch,compressed,pitch,autoCall,batter,pitcher,stance,side,repertoireForPitcher,substitutePitcher,Record,Scoring};
