(function(root,factory){
  const dep=(name,file)=>root[name]||(typeof module==='object'&&module.exports?require('./'+file):null);
  const api=factory(dep('DefensiveReachSecureFoundation','defensive-reach-secure-foundation.js'),dep('DefensiveRunnerThrowSettlementFoundation','defensive-runner-throw-settlement-foundation.js'),dep('DefensiveDecisionThrowFoundation','defensive-decision-throw-foundation.js'),dep('ForceAdvancement','force-advancement.js'));
  root.ThirdStrikeContinuation=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='undefined'?this:globalThis,function(Secure,Timing,Actions,Force){
  'use strict';
  const VERSION='third-strike-continuation-v0.1';
  const PARAMETERS={version:'third-strike-timing-v0.1',units:'relative-discrete',calibrated:false,
    looseRange:[1.5,7],reactionBase:1.5,reactionWeight:.07,movementBase:1,movementSpeed:.12,movementRange:.06,
    recoveryDemand:2,recoveryVariation:4,recoveryDelay:1.5,secureDelay:.25,
    firstBaseDistance:11.3,releaseDelay:.4,throwBase:2.8,throwArm:.18,receiveDelay:.25,touchDelay:.15,tagDelay:.25,
    throwDemand:3,receiveDemand:2,stageVariation:8,throwRecovery:3,receiveRecovery:2,
    voluntaryAdvanceDistance:4,runnerReadDelay:.4,tagReachBeforeBase:.15,
    positions:{C:[0,0],P:[0,5],'1B':[7,8],'2B':[4,12],'3B':[-7,8],SS:[-4,12],LF:[-12,24],CF:[0,28],RF:[12,24]},
    bases:{first:[8,8],second:[0,16],third:[-8,8],home:[0,0]},
    runnerTiming:'existing deriveRunnerArrival / normalStart',tie:'runnerSafe',policy:'one defensive contest; no invented WP/PB or RBI/ER'};
  const copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
  function hash(x){let h=2166136261;for(const c of JSON.stringify(x)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(16).padStart(8,'0');}
  const fail=why=>{throw Error('THIRD_STRIKE_SOURCE_INVALID:'+why);};
  function validatePitch(source){
    const e=source?.pitchEvent,p=e?.pitch;
    const g=p?.groundContact;
    if(g&& (g.version!=='pitch-ground-contact-v0.1'||g.beforePlate!==true||!Number.isFinite(g.relativeTime)||g.relativeTime>=0
      ||Object.keys(g).sort().join(',')!=='beforePlate,relativeTime,version'||p.touchedGround!==true||p.bounced!==true||p.catchEligible!==false))fail('ground contact source');
    if(!source?.matchId||!Number.isFinite(source.matchSeed)||!source.paIdentity?.startsWith(source.matchId+'|')
      || !p || p.paIdentity!==source.paIdentity || p.pitchId!==`${source.paIdentity}|pitch-${e.pitchNumber}`
      || p.pitcherId!==source.pitcherId || e.paResult!=='strikeout' || e.countBefore?.strikes!==2 || e.countAfter?.strikes!==3
      || e.contact===true || !['calledStrike','swingingStrike'].includes(e.pitchResult)
      || e.deadBall===true || p.deadBall===true || p.hitBatter===true || p.foulTip===true
      || ((p.touchedGround===true||p.bounced===true)&&!g)
      || (e.pitchResult==='calledStrike' && (e.action!=='take'||p.strike!==true||p.touchedGround===true||p.bounced===true))
      || (e.pitchResult==='swingingStrike'&&(e.action!=='swing'||e.contact!==false)))fail('not legal live third strike');
    return e;
  }
  function receive(source,catcher,sample){
    validatePitch(source);
    if(!catcher?.id||catcher.position!=='C'||catcher.id===source.batterId||catcher.id===source.pitcherId)fail('catcher');
    const input={paIdentity:source.paIdentity,batterId:source.batterId,pitcherId:source.pitcherId,
      pitchEvent:copy(source.pitchEvent),catcher:copy(catcher.reception),sample};
    if(source.pitchEvent.pitch.groundContact?.version==='pitch-ground-contact-v0.1') {
      if(source.pitchEvent.pitch.groundContact.beforePlate!==true||source.pitchEvent.pitch.strike!==false||source.pitchEvent.pitchResult!=='swingingStrike')fail('grounded pitch not legal swinging K');
      return freeze({input,execution:{version:'third-strike-ground-reception-v0.1',identity:source.pitchEvent.pitch.pitchId+'|ground-contact',
        status:'unclosed',caught:false,paIdentity:source.paIdentity,batterId:source.batterId,pitcherId:source.pitcherId,catcherId:catcher.id,
        pitchIdentity:source.pitchEvent.pitch.pitchId,strikeType:'swingingStrike',catchBeforeGround:false,
        groundContact:copy(source.pitchEvent.pitch.groundContact),consumedRng:false,possession:{status:'unresolved',holderId:null},
        authority:'originalPitchGroundContact+actualSwingingThirdStrike'}});
    }
    if(catcher.id!=='player'){
      const execution=Secure.resolveThirdStrikeCatch(input);
      if(!['completed','unclosed'].includes(execution.status))fail(execution.reason);
      return freeze({input,execution});
    }
    // Same secure demand and sample convention as the existing NPC owner, using
    // this player's formally captured skills rather than the NPC raw adapter.
    if(!Number.isFinite(sample)||sample<0||sample>=1)fail('sample');
    const c=catcher.capabilities,margin=Math.round((.8*c.fielding+.2*c.fielding-2.5+(.5-sample)*2)*10000)/10000,caught=margin>=0;
    return freeze({input,execution:{version:'third-strike-player-reception-v0.1',identity:source.pitchEvent.pitch.pitchId+'|player|third-strike-catch',
      status:caught?'completed':'unclosed',caught,paIdentity:source.paIdentity,batterId:source.batterId,pitcherId:source.pitcherId,catcherId:catcher.id,
      pitchIdentity:source.pitchEvent.pitch.pitchId,strikeType:source.pitchEvent.pitchResult,catchBeforeGround:caught,margin,demand:2.5,
      capabilities:copy(c),sample,consumedRng:false,possession:{status:caught?'controlled':'unresolved',holderId:caught?catcher.id:null},
      authority:'actualThirdStrike+activePlayerCatcher+ownCapabilities'}});
  }
  function validateInput(input){
    validatePitch(input.source);const {before,actors,runners}=input;
    if(!before||before.outs<0||before.outs>2||before.runners.length!==3||before.batterId!==input.source.batterId
      ||new Set(before.runners.filter(Boolean)).size!==before.runners.filter(Boolean).length||before.runners.includes(before.batterId)
      ||!Array.isArray(actors)||new Set(actors.map(a=>a.id)).size!==9||new Set(actors.map(a=>a.position)).size!==9
      ||actors.some(a=>!Number.isFinite(a.speed)||Object.values(a.capabilities).some(v=>!Number.isFinite(v)))
      ||!runners||![before.batterId,...before.runners.filter(Boolean)].every(id=>runners.some(r=>r.id===id&&Number.isFinite(r.speed)))
      ||!Number.isInteger(input.rngCursor))fail('before / actual actors');
    const c=actors.find(a=>a.position==='C'),p=actors.find(a=>a.position==='P');
    if(c?.id!==input.reception.execution.catcherId||p?.id!==input.source.pitcherId
      ||input.reception.execution.caught!==false||input.reception.execution.status!=='unclosed')fail('uncaught evidence');
  }
  function realize(input){
    validateInput(input);if(!Number.isFinite(input.sample)||input.sample<0||input.sample>=1)fail('supplement sample');
    const draw=label=>parseInt(hash([VERSION,input.source.matchSeed,input.source.pitchEvent.pitch.pitchId,input.sample,label]),16)/4294967296;
    const c=input.actors.find(a=>a.position==='C'),cap=c.capabilities;
    const distance=PARAMETERS.looseRange[0]+draw('loose-distance')*(PARAMETERS.looseRange[1]-PARAMETERS.looseRange[0]);
    const firstTouchAt=Math.max(.5,PARAMETERS.reactionBase-cap.reaction*PARAMETERS.reactionWeight)
      +distance/(PARAMETERS.movementBase+c.speed*PARAMETERS.movementSpeed+cap.range*PARAMETERS.movementRange);
    const margin=cap.fielding+(draw('recovery:'+c.id)-.5)*PARAMETERS.recoveryVariation-PARAMETERS.recoveryDemand;
    const stableControlAt=firstTouchAt+PARAMETERS.secureDelay+(margin<0?PARAMETERS.recoveryDelay:0);
    const eligible=!input.before.runners[0]||input.before.outs===2;
    const force=eligible?Force.buildInitialLiveBallForceChain({runners:input.before.runners,batterRunnerId:input.before.batterId}):null;
    const intents=[],destinations=new Set();
    for(let i=2;i>=0;i--){const id=input.before.runners[i];if(!id)continue;
      const forced=force?.forceTargets[id]===['second','third','home'][i];
      const advance=!!forced||(distance>=PARAMETERS.voluntaryAdvanceDistance && (i===2||!input.before.runners[i+1]||intents.some(x=>x.id===input.before.runners[i+1]&&x.advance)));
      const actor=input.runners.find(r=>r.id===id),arrivalAt=PARAMETERS.runnerReadDelay+Timing.deriveRunnerArrival({speed:actor.speed,startQuality:'normalStart',advancementProgress:'early'}).relativeArrival;
      intents.push({id,origin:i+1,target:advance?i+2:i+1,advance,forced:!!forced,arrivalAt,
        basis:forced?'eligibleBRForceChain':advance?'observedLooseBallDistance+freeDestination':'hold'});
    }
    if(eligible)intents.push({id:input.before.batterId,origin:'batter',target:1,advance:true,forced:true,
      arrivalAt:Timing.deriveRunnerArrival({speed:input.runners.find(r=>r.id===input.before.batterId).speed,startQuality:'normalStart',advancementProgress:'early'}).relativeArrival,basis:'WBSC10.2.2'});
    for(const i of intents.filter(i=>i.target<4)){if(destinations.has(i.target))fail('runner collision');destinations.add(i.target);}
    const direction=draw('side')<.5?'backstopLeft':'backstopRight';
    const result={version:VERSION,parameterVersion:PARAMETERS.version,source:copy(input.source),before:copy(input.before),actors:copy(input.actors),runners:copy(input.runners),
      reception:copy(input.reception),rngCursor:input.rngCursor,eligible,strikeoutEstablished:true,
      sampling:{authority:'BattedBallPhysical.deterministicUnit / namespace g2-third-strike-continuation',sample:input.sample,consumedRng:false,seed:input.source.matchSeed},
      looseBall:{distance,direction,point:[distance*.35*(direction==='backstopLeft'?-1:1),-distance*.94],observedAt:0},
      recovery:{actorId:c.id,firstTouchAt,stableControlAt,margin},intents,force,
      draws:Object.fromEntries(input.actors.map(a=>[a.id,{throw:draw('throw:'+a.id),receive:draw('receive:'+a.id)}]))};
    result.digest=hash(result);return freeze(result);
  }
  function validate(r,input){
    validateInput(input);const copyR=copy(r),digest=copyR.digest;delete copyR.digest;
    if(r.version!==VERSION||r.parameterVersion!==PARAMETERS.version||digest!==hash(copyR)
      ||!same(r.source,input.source)||!same(r.before,input.before)||!same(r.actors,input.actors)||!same(r.runners,input.runners)
      ||!same(r.reception,input.reception)||r.rngCursor!==input.rngCursor)fail('stale realization');return r;
  }
  function routes(r){
    const result=[{routeId:'thirdStrikeFirst',matchDecision:'thirdStrikeFirst',target:r.eligible?'first':'control',
      text:r.eligible?'控制球後處理打者跑者':'穩定控球，確認壘上跑者',objective:'secureFirst',baseballValue:'oneOut',riskProfile:'conservative'}];
    const lead=r.intents.filter(i=>i.origin!=='batter'&&i.advance).sort((a,b)=>b.origin-a.origin)[0];
    if(lead)result.push({routeId:'thirdStrikeLead',matchDecision:'thirdStrikeLead',target:'lead',runnerId:lead.id,
      text:'處理正在進壘的前位跑者',objective:'preventRun',baseballValue:'leadOut',riskProfile:'leadRunner'});return result;
  }
  function execute(r,routeId='thirdStrikeFirst'){
    const route=routes(r).find(x=>x.routeId===routeId);if(!route)fail('route');
    const identity=r.source.pitchEvent.pitch.pitchId+'|uncaught-continuation',actions=[],retirements=[],c=r.actors.find(a=>a.position==='C');
    const add=(a,type,status,time,dependsOn=[],extra={})=>{const id=identity+'|action|'+(actions.length+1);actions.push({actorId:a.id,actorPosition:a.position,type,status,time,dependsOn,...extra});return id;};
    if(!r.eligible){add(c,'ruleOut','completed',0,[],{runnerId:r.before.batterId,targetBase:'batter',ruleRef:'WBSC9.10.3/17.1.3.1',firstOccupiedAtPitch:true,outsAtPitch:r.before.outs});
      retirements.push({runnerId:r.before.batterId,targetBase:'batter',outType:'strikeout',isBatterRunner:true,sequence:1,order:0,ruleRef:'WBSC9.10.3'});}
    const touched=add(c,'field',r.recovery.margin>=0?'completed':'failed',r.recovery.margin>=0?r.recovery.stableControlAt:r.recovery.firstTouchAt,[],{firstTouchAt:r.recovery.firstTouchAt});
    const held=r.recovery.margin>=0?touched:add(c,'field','completed',r.recovery.stableControlAt,[],{recoveryOf:touched});
    let contest=null;
    const target=route.target==='lead'?r.intents.find(i=>i.id===route.runnerId):route.target==='first'?r.intents.find(i=>i.origin==='batter'):null;
    if(target){
      const names=['first','second','third','home'],base=names[target.target-1],position={first:'1B',second:'2B',third:'3B',home:'C'}[base];
      const receiver=r.actors.find(a=>a.position===position);let terminal,completeAt;
      const force=target.forced;
      const targetPoint=PARAMETERS.bases[base],movement=a=>PARAMETERS.movementBase+a.speed*PARAMETERS.movementSpeed+a.capabilities.range*PARAMETERS.movementRange;
      const distance=Math.hypot(targetPoint[0]-r.looseBall.point[0],targetPoint[1]-r.looseBall.point[1]);
      if(receiver.id===c.id){const returnAt=r.recovery.stableControlAt+distance/movement(c);
        completeAt=force?returnAt+PARAMETERS.touchDelay:Math.max(returnAt+PARAMETERS.tagDelay,target.arrivalAt-PARAMETERS.tagReachBeforeBase);
        terminal=add(c,force?'baseTouch':'tag','completed',completeAt,[held],{runnerId:target.id,targetBase:base,ballControlled:true});}
      else {
        const throwMargin=c.capabilities.throwing+(r.draws[c.id].throw-.5)*PARAMETERS.stageVariation-PARAMETERS.throwDemand;
        const initial=PARAMETERS.positions[receiver.position],readyAt=Math.max(.5,PARAMETERS.reactionBase-receiver.capabilities.reaction*PARAMETERS.reactionWeight)
          +Math.hypot(targetPoint[0]-initial[0],targetPoint[1]-initial[1])/movement(receiver);
        const flightTime=distance/(PARAMETERS.throwBase+c.capabilities.arm*PARAMETERS.throwArm);
        const releaseAt=Math.max(r.recovery.stableControlAt+PARAMETERS.releaseDelay,readyAt-flightTime);
        const arrivalAt=releaseAt+flightTime;
        const thrown=add(c,'throw',throwMargin>=0?'completed':'failed',arrivalAt,[held],{receiverId:receiver.id,targetBase:base,runnerId:target.id,releaseAt});
        const receiveMargin=receiver.capabilities.fielding+(r.draws[receiver.id].receive-.5)*PARAMETERS.stageVariation-PARAMETERS.receiveDemand;
        const caught=throwMargin>=0&&receiveMargin>=0;
        const receiveAt=arrivalAt+PARAMETERS.receiveDelay;
        const received=add(receiver,'receive',caught?'completed':'failed',receiveAt,[thrown],{runnerId:target.id,targetBase:base,readyAt,targetPoint});
        const secureAt=receiveAt+(throwMargin<0?PARAMETERS.throwRecovery:receiveMargin<0?PARAMETERS.receiveRecovery:0);
        const controlled=caught?received:add(receiver,'field','completed',secureAt,throwMargin>=0?[thrown]:[],{recoveryOf:received});
        completeAt=force?secureAt+PARAMETERS.touchDelay:Math.max(secureAt+PARAMETERS.tagDelay,target.arrivalAt-PARAMETERS.tagReachBeforeBase);
        terminal=add(receiver,force?'baseTouch':'tag','completed',completeAt,[controlled],{runnerId:target.id,targetBase:base,ballControlled:true});
      }
      const out=completeAt<target.arrivalAt;
      contest={runnerId:target.id,targetBase:base,runnerArrivalAt:target.arrivalAt,completedAt:completeAt,out,terminalActionId:terminal,receiverId:receiver.id,force};
      if(out)retirements.push({runnerId:target.id,targetBase:base,outType:target.origin==='batter'?'batterRunnerBeforeFirst':force?'force':'nonForceTag',
        isBatterRunner:target.origin==='batter',beforeFirst:target.origin==='batter',sequence:retirements.length+1,order:completeAt,
        ...(force&&target.origin!=='batter'?{forceStateAtRetirement:{forceTargets:r.force.forceTargets}}:{})});
    }
    const outIds=new Set(retirements.map(x=>x.runnerId)),bases=[null,null,null],scoring=[],changes=[];
    const thirdOut=retirements[2-r.before.outs],br=r.intents.find(i=>i.origin==='batter');
    const batterReachedFirst=!!br&&!outIds.has(br.id)&&(!thirdOut||br.arrivalAt<=thirdOut.order);
    for(const i of r.intents){const retired=outIds.has(i.id),to=retired?'out':i.target===4?'home':i.target;
      changes.push({runnerId:i.id,from:i.origin,to,targetBase:to,retired,scored:to==='home',forced:i.forced,arrivalAt:i.arrivalAt,basis:i.basis});
      if(!retired){if(i.target===4)scoring.push({runnerId:i.id,order:i.arrivalAt});else{if(bases[i.target-1])fail('destination collision');bases[i.target-1]=i.id;}}}
    if(!r.eligible)changes.push({runnerId:r.before.batterId,from:'batter',to:'out',retired:true,scored:false,basis:'WBSC9.10.3'});
    const actionFacts=Actions.createActionFacts({playIdentity:identity,physicalIdentity:r.source.pitchEvent.pitch.pitchId,sourceAuthority:VERSION,actions});
    const defensiveAttribution=Actions.projectDefensiveAttribution(actionFacts,retirements);
    return freeze({version:VERSION,identity,routeId,realizationDigest:r.digest,strikeoutEstablished:true,batterRunnerEligible:r.eligible,
      batterRetired:outIds.has(r.before.batterId),batterReachedFirst,contest,actionFacts,defensiveAttribution,
      runnerFacts:{outsCreated:retirements.length,runnersAfter:bases,runnerChanges:changes,scoringAttempts:scoring,orderedRetirements:retirements},
      scoring:{status:'pendingG3',fields:['WP','PB','RBI','ER'],reason:'No ordinary-effort WP/PB adjudication; strikeout is never a hit'}});
  }
  return freeze({VERSION,PARAMETERS,receive,validatePitch,realize,validate,routes,execute,hash});
});
