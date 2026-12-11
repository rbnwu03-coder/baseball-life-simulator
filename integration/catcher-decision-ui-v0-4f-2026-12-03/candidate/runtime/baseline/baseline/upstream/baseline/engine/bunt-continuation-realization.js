(function (root, factory) {
  const dep = name => root[name] || (typeof module === 'object' && module.exports ? require('./' + {
    ForceAdvancement: 'force-advancement.js', DefensiveRunnerThrowSettlementFoundation: 'defensive-runner-throw-settlement-foundation.js',
    DefensiveDecisionThrowFoundation: 'defensive-decision-throw-foundation.js'
  }[name]) : null);
  const api = factory(dep('ForceAdvancement'), dep('DefensiveRunnerThrowSettlementFoundation'), dep('DefensiveDecisionThrowFoundation'));
  root.BuntContinuationRealization = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Force, Timing, Actions) {
  'use strict';
  const VERSION = 'bunt-continuation-realization-v0.1';
  // Relative distance/time units, NOT metres/seconds or calibrated probabilities.
  // These additive game-design assumptions do not change player ability formulas.
  const PARAMETERS = {
    version: 'bunt-continuation-parameters-v0.1', units: 'discrete-relative', calibrated: false,
    positions: { C:[0,-1], P:[0,5], '1B':[7,8], '2B':[4,12], SS:[-4,12], '3B':[-7,8], LF:[-12,24], CF:[0,28], RF:[12,24] },
    bases: { first:[8,8], second:[0,16], third:[-8,8], home:[0,0] },
    directions: { firstBaseSide:[.707,.707], pitcherArea:[0,1], secondBaseSide:[.55,.835], thirdBaseSide:[-.707,.707] },
    ground: { dead:{range:1.6,velocity:.7}, soft:{range:3.8,velocity:1.4}, controlled:{range:8,velocity:2.6}, hard:{range:14,velocity:4.5} },
    step:.25, reactionBase:1.3, reactionWeight:.06, catcherStanceDelay:.8,
    mobilityBase:.7, mobilityWeight:.12, rangeWeight:.05, secureBase:.35, secureWeight:.02,
    popRange:[2,5], popGroundTime:[2.2,4.2], fieldDemand:3, popDemand:4,
    variationWidth:8, recoveryDelay:2, releaseTime:.45, throwSpeedBase:2.8, armWeight:.18,
    receiveTime:.25, touchTime:.15, missedThrowDelay:3, missedReceiveDelay:2,
    popRunnerReadDelay:1, pitcherCoverPreference:.5, tiePolicy:'runnerSafe',
    runnerTiming:'DefensiveRunnerThrowSettlementFoundation.deriveRunnerArrival',
    runnerPolicy:'forcedAdvanceOne_unforcedHold_popCatchReturnNoAppeal',
    scoringPolicy:'G3-unclassified-safe-reach-no-invented-hit-error-sacrifice'
  };
  const clone = x => JSON.parse(JSON.stringify(x));
  function freeze(x) { if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.values(x).forEach(freeze); Object.freeze(x); } return x; }
  const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
  function hash(x) { let h=2166136261; for (const c of JSON.stringify(x)) { h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return (h>>>0).toString(16).padStart(8,'0'); }
  const dist = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const fail = () => { throw Error('BUNT_REALIZATION_SOURCE_OR_RECEIPT_INVALID'); };
  function checkInput(input) {
    const {source,before,actors,runners}=input;
    if (!source?.matchId || !Number.isFinite(source.matchSeed) || !Number.isInteger(input.rngCursor) || input.rngCursor<0
      || !source.paIdentity?.startsWith(source.matchId+'|') || !source.pitchIdentity || !source.handoffIdentity
      || source.physicalTruth?.paTacticalPlan?.identity !== source.paIdentity
      || source.physicalTruth?.currentPitchTacticalCommitment?.pitchIdentity !== source.pitchIdentity
      || !['groundBunt','popBunt'].includes(source.physicalTruth?.fairBallType)
      || source.physicalTruth.contactResult !== 'fairContact' || !before || before.outs<0 || before.outs>2
      || !Array.isArray(before.runners) || before.runners.length!==3 || new Set(before.runners.filter(Boolean)).size!==before.runners.filter(Boolean).length
      || before.runners.includes(before.batterId) || !Array.isArray(actors) || actors.length!==9
      || new Set(actors.map(a=>a.id)).size!==9 || new Set(actors.map(a=>a.position)).size!==9
      || actors.some(a=>!a.id || !Number.isFinite(a.speed) || !PARAMETERS.positions[a.position] || !a.capabilities || Object.values(a.capabilities).some(n=>!Number.isFinite(n)))
      || !Array.isArray(runners) || runners.length!==before.runners.filter(Boolean).length+1
      || runners.some(r=>!r.id || !Number.isFinite(r.speed)) || new Set(runners.map(r=>r.id)).size!==runners.length
      || ![before.batterId,...before.runners.filter(Boolean)].every(id=>runners.some(r=>r.id===id))) fail();
    const t=source.physicalTruth;
    if (t.fairBallType==='groundBunt' && (!PARAMETERS.ground[t.pace] || !PARAMETERS.directions[t.placement])) fail();
  }
  function speed(a) { return Math.max(.2,PARAMETERS.mobilityBase + a.speed*PARAMETERS.mobilityWeight+a.capabilities.range*PARAMETERS.rangeWeight); }
  function arrival(a,point) { return Math.max(.5,PARAMETERS.reactionBase-a.capabilities.reaction*PARAMETERS.reactionWeight)
    +(a.position==='C'?PARAMETERS.catcherStanceDelay:0)+dist(PARAMETERS.positions[a.position],point)/speed(a); }
  function realize(input) {
    checkInput(input);
    if (!Number.isFinite(input.sample) || input.sample<0 || input.sample>=1) fail();
    if(input.sampling?.seed!==input.source.matchSeed || input.sampling.cursorBefore!==input.rngCursor
      || input.sampling.cursorAfter!==input.rngCursor+1) fail();
    const {source,actors}=input, truth=source.physicalTruth;
    const draw = label => parseInt(hash([VERSION,input.sample,source.pitchIdentity,label]),16)/4294967296;
    const pop=truth.fairBallType==='popBunt';
    const sector=pop?Object.keys(PARAMETERS.directions)[Math.floor(draw('pop-sector')*4)]:truth.placement;
    const d=PARAMETERS.directions[sector], range=pop?PARAMETERS.popRange[0]+draw('pop-range')*(PARAMETERS.popRange[1]-PARAMETERS.popRange[0]):PARAMETERS.ground[truth.pace].range;
    const landing=[d[0]*range,d[1]*range];
    const travelEndAt=pop?PARAMETERS.popGroundTime[0]+draw('pop-ground-time')*(PARAMETERS.popGroundTime[1]-PARAMETERS.popGroundTime[0]):range/PARAMETERS.ground[truth.pace].velocity;
    const groundAt=pop?travelEndAt:0;
    const candidates=actors.map(a=>{
      let at=arrival(a,landing), point=landing;
      if (!pop) for(let t=PARAMETERS.step;t<=travelEndAt;t+=PARAMETERS.step) {
        const p=[d[0]*range*t/travelEndAt,d[1]*range*t/travelEndAt];
        if(arrival(a,p)<=t) {at=t;point=p;break;}
      }
      return {actorId:a.id,position:a.position,arrivalAt:at,point,canTouchBeforeGround:pop&&at<=groundAt};
    }).sort((a,b)=>a.arrivalAt-b.arrivalAt || a.actorId.localeCompare(b.actorId));
    const primary=candidates[0], a=actors.find(a=>a.id===primary.actorId);
    const variation=(draw('field:'+a.id)-.5)*PARAMETERS.variationWidth;
    const secureMargin=a.capabilities.fielding*.75+a.capabilities.reaction*.25+variation-(pop?PARAMETERS.popDemand:PARAMETERS.fieldDemand);
    const secureDelay=Math.max(.15,PARAMETERS.secureBase-a.capabilities.fielding*PARAMETERS.secureWeight);
    const caught=pop && primary.canTouchBeforeGround && secureMargin>=0 && primary.arrivalAt+secureDelay<groundAt;
    const firstTouchAt=pop?(primary.canTouchBeforeGround?primary.arrivalAt:Math.max(groundAt,primary.arrivalAt)):primary.arrivalAt;
    const controlAt=caught?firstTouchAt+secureDelay:Math.max(pop||secureMargin<0?travelEndAt:0,firstTouchAt,
      secureMargin<0?arrival(a,landing):0)+secureDelay+(secureMargin<0?PARAMETERS.recoveryDelay:0);
    const result={version:VERSION,parameterVersion:PARAMETERS.version,identity:source.handoffIdentity+'|realization',
      source:clone(source),before:clone(input.before),actors:clone(actors),runners:clone(input.runners),
      sampling:clone(input.sampling),sample:input.sample,
      trajectory:{kind:truth.fairBallType,sector,range,landing,groundAt,movingUntil:travelEndAt,stoppedAt:pop?null:travelEndAt,parameters:PARAMETERS.version},
      candidates,primaryId:a.id,physical:{firstTouchAt,groundAt,secureDelay,secureMargin,stableControlAt:controlAt,caughtBeforeGround:caught,
        firstTouchPoint:primary.point,controlPoint:pop||secureMargin<0?landing:primary.point},
      stageDraws:Object.fromEntries(actors.map(a=>[a.id,{throw:draw('throw:'+a.id),receive:draw('receive:'+a.id)}]))};
    result.digest=hash(result); return freeze(result);
  }
  function validate(realization,input) {
    checkInput(input);
    if (!realization || realization.version!==VERSION || realization.parameterVersion!==PARAMETERS.version) fail();
    const copy=clone(realization), digest=copy.digest;delete copy.digest;
    if (digest!==hash(copy) || !same(realization.source,input.source) || !same(realization.before,input.before)
      || !same(realization.actors,input.actors) || !same(realization.runners,input.runners)
      || realization.sampling.seed!==input.source.matchSeed || realization.sampling.cursorAfter!==input.rngCursor) fail();
    // A damaged saved trajectory is rejected; it is never regenerated from a new draw.
    return realization;
  }
  function routes(r) {
    const first={routeId:'buntFirst',matchDecision:'buntFirst',text:'先確保一壘出局',targetBase:'first',
      objective:'secureFirst',baseballValue:'oneOut',riskProfile:'conservative',commitmentKey:'first'};
    if(r.physical.caughtBeforeGround || !r.before.runners[0]) return [first];
    const target=r.before.runners[2]&&r.before.runners[1]?'home':r.before.runners[1]?'third':'second';
    return [first,{routeId:'buntLead',matchDecision:'buntLead',text:'挑戰前位跑者的封殺',targetBase:target,
      objective:'preventAdvance',baseballValue:'leadOut',riskProfile:'leadRunner',commitmentKey:target}];
  }
  function execute(r,routeId='buntFirst') {
    const route=routes(r).find(x=>x.routeId===routeId);if(!route)fail();
    const {before,physical:p}=r, primary=r.actors.find(a=>a.id===r.primaryId), identity=r.source.handoffIdentity+'|continuation';
    const actions=[], add=(actor,type,status,time,dependsOn=[],extra={})=>{
      const id=identity+'|action|'+(actions.length+1);
      actions.push({actorId:actor.id,actorPosition:actor.position,type,status,time,dependsOn,
        runnerId:before.batterId,targetBase:'first',...extra});return id;
    };
    const chain=Force.buildInitialLiveBallForceChain({runners:before.runners,batterRunnerId:before.batterId});
    let runnerSettlement, retirements=[], receiver=null, contest=null, returnFacts=[];
    if(p.caughtBeforeGround) {
      add(primary,'catch','completed',p.stableControlAt,[],{caughtBeforeGround:true,targetBase:'caught',groundAt:p.groundAt});
      retirements=[{runnerId:before.batterId,targetBase:'caught',outType:'caughtBallOut',sequence:1,isBatterRunner:true,beforeFirst:true}];
      returnFacts=before.runners.map((id,i)=>id?{runnerId:id,originBase:i+1,startedAwayAt:0,
        readCatchAt:p.stableControlAt,retouchAt:p.stableControlAt+PARAMETERS.popRunnerReadDelay+Math.max(.5,Timing.deriveRunnerArrival({speed:r.runners.find(x=>x.id===id).speed,startQuality:'brokenStart',movementProgress:'early'}).relativeArrival/2),
        status:'returned',appealAttempted:false}:null).filter(Boolean);
      runnerSettlement={initialForceChain:chain,forceChainAfter:Force.deriveForceChainAfterRetirements(chain,[before.batterId]),
        outsCreated:1,outRunnerIds:[before.batterId],retirements,runnersAfter:before.runners.slice(),scoringRunnerIds:[],
        runnerChanges:[{runnerId:before.batterId,from:'batter',to:'out',retired:true},...returnFacts.map(x=>({runnerId:x.runnerId,from:x.originBase,to:x.originBase,returned:true}))]};
    } else {
      const field=add(primary,'field',p.secureMargin>=0?'completed':'failed',p.secureMargin>=0?p.stableControlAt:p.firstTouchAt,[],{firstTouchAt:p.firstTouchAt});
      const control=p.secureMargin>=0?field:add(primary,'field','completed',p.stableControlAt,[],{recoveryOf:field});
      const target=route.targetBase, point=PARAMETERS.bases[target], baseIndex=['first','second','third','home'].indexOf(target);
      const runnerId=target==='first'?before.batterId:before.runners[baseIndex-1];
      const runner=r.runners.find(x=>x.id===runnerId);
      const runnerAt=Timing.deriveRunnerArrival({speed:runner.speed,startQuality:r.trajectory.kind==='popBunt'?'brokenStart':'normalStart',movementProgress:'early'}).relativeArrival;
      const natural={first:'1B',second:'2B',third:'3B',home:'C'}[target];
      const available=r.actors.filter(a=>a.id!==primary.id && (a.position===natural || (target==='first'&&['P','2B'].includes(a.position)) || (target==='second'&&a.position==='SS')));
      receiver=available.sort((a,b)=>arrival(a,point)-arrival(b,point)+(a.position==='P'?-PARAMETERS.pitcherCoverPreference:0)-(b.position==='P'?-PARAMETERS.pitcherCoverPreference:0))[0];
      if(!receiver)fail();
      // A fielder already holding the ball can run to the base; a vacated first
      // otherwise needs a distinct, arrived covering receiver. No phantom 1B.
      const carryAt=p.stableControlAt+dist(p.controlPoint,point)/speed(primary)+PARAMETERS.touchTime;
      const canCarry=primary.position===natural && carryAt<=p.stableControlAt+1.5;
      let touchAt, terminal;
      if(canCarry) {
        receiver=primary;touchAt=carryAt;
        terminal=add(primary,'baseTouch','completed',touchAt,[control],{runnerId,targetBase:target,ballControlled:true});
      } else {
        const releaseAt=Math.max(p.stableControlAt+PARAMETERS.releaseTime,arrival(receiver,point)-.1);
        const throwAt=releaseAt+dist(p.controlPoint,point)/(PARAMETERS.throwSpeedBase+primary.capabilities.arm*PARAMETERS.armWeight);
        const throwMargin=primary.capabilities.throwing+(r.stageDraws[primary.id].throw-.5)*PARAMETERS.variationWidth-3;
        const thrown=add(primary,'throw',throwMargin>=0?'completed':'failed',throwAt,[control],{receiverId:receiver.id,runnerId,targetBase:target,releaseAt});
        const receiveMargin=receiver.capabilities.fielding+(r.stageDraws[receiver.id].receive-.5)*PARAMETERS.variationWidth-2;
        const received=throwMargin>=0&&receiveMargin>=0;
        const receiveAt=throwAt+PARAMETERS.receiveTime;
        const receive=add(receiver,'receive',received?'completed':'failed',receiveAt,[thrown],{runnerId,targetBase:target,arrivedAt:arrival(receiver,point)});
        const stableAt=receiveAt+(throwMargin<0?PARAMETERS.missedThrowDelay:receiveMargin<0?PARAMETERS.missedReceiveDelay:0);
        // The failed receive is retained as a separate fact. Recovery still
        // depends on a completed supplying throw, so its actual actor keeps A.
        // An unusable throw cannot be promoted into a completed dependency.
        const held=received?receive:add(receiver,'field','completed',stableAt,throwMargin>=0?[thrown]:[],{runnerId,targetBase:target,recoveryOf:receive});
        touchAt=stableAt+PARAMETERS.touchTime;
        terminal=add(receiver,'baseTouch','completed',touchAt,[held],{runnerId,targetBase:target,ballControlled:true});
      }
      const out=touchAt<runnerAt;
      contest={runnerId,targetBase:target,runnerArrivalAt:runnerAt,touchAt,out,terminalActionId:terminal,receiverId:receiver.id,covering:receiver.position!==natural};
      retirements=out?[{runnerId,targetBase:target,outType:target==='first'?'batterRunnerBeforeFirst':'force',sequence:1}]:[];
      runnerSettlement=Force.settleForceAdvancement({forceChain:chain,movementIntents:Force.buildMovementIntents(chain),retirements});
    }
    const actionFacts=Actions.createActionFacts({playIdentity:identity,physicalIdentity:r.source.pitchIdentity,sourceAuthority:VERSION,actions});
    const defensiveAttribution=Actions.projectDefensiveAttribution(actionFacts,runnerSettlement.retirements);
    return freeze({version:VERSION,identity,realizationDigest:r.digest,routeId,primaryId:primary.id,receiverId:receiver?.id||null,
      physical:p,contest,returnFacts,runnerSettlement,actionFacts,defensiveAttribution,
      scoring:runnerSettlement.outRunnerIds.includes(before.batterId)?
        !p.caughtBeforeGround && before.outs<2 && chain.forcedRunners.length
          ? {result:'out',status:'pendingG3',gap:'batter retirement established; sacrifice/AB/RBI adjudication lacks ordinary-effort policy'}
          : {result:'out',status:'batterRetired'}:
        {result:'buntReachUnclassified',status:'pendingG3',gap:'ordinary-effort / sacrifice / fielders-choice scoring policy not established'}});
  }
  return freeze({VERSION,PARAMETERS,realize,validate,routes,execute,hash});
});
