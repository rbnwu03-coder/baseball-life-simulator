(function(root,factory){
  const dep=(n,p)=>root[n]||(typeof module==='object'&&module.exports?require('./'+p):null);
  const api=factory(dep('ForceAdvancement','force-advancement.js'),dep('DefensiveDecisionThrowFoundation','defensive-decision-throw-foundation.js'),dep('DefensiveReachSecureFoundation','defensive-reach-secure-foundation.js'));
  root.FlyRetouchRules=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='undefined'?this:globalThis,function(Force,Actions,Secure){
  'use strict';
  const VERSION='fly-retouch-v0.1',copy=x=>JSON.parse(JSON.stringify(x));
  const P={version:VERSION,calibrated:false,units:'coarse-relative',positions:{C:[0,0],P:[0,5],'1B':[7,8],'2B':[4,12],'3B':[-7,8],SS:[-4,12],LF:[-18,22],CF:[0,27],RF:[18,22]},
    bases:{first:[8,8],second:[0,16],third:[-8,8],home:[0,0]},baseTouchRadius:.4,stanceOffset:.6,secureDelay:.25,releaseDelay:.4,throwBase:2.8,throwArm:.18,receiveDelay:.25,tagDelay:.25,
    recoveryDelay:.5,recoveryMargin:.25,throwRecovery:3,receiveRecovery:2,stageVariation:8,referenceAbility:5,referenceSpeed:5,tie:'runnerSafe'};
  const names=['first','second','third','home'],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const fail=why=>{throw Error('FLY_RETOUCH_INVALID:'+why);},check=(ok,why)=>{if(!ok)fail(why);};
  const hash=x=>{let h=2166136261;for(const c of JSON.stringify(x)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(16).padStart(8,'0');};
  const unit=(...x)=>parseInt(hash(x),16)/4294967296;
  const move=a=>1+.12*a.speed+.06*a.capabilities.range,reaction=a=>Math.max(.5,1.5-.07*a.capabilities.reaction);
  const territory=p=>p[1]>=Math.abs(p[0])?'fair':'foul';
  function geometry(physical,launch={}){
    const angle=Number.isFinite(launch.spray)?(-60+120*launch.spray):({leftSide:-35,middle:0,rightSide:35}[physical.direction]??0),radius=physical.depth==='deep'?30:24;
    const point=[Math.sin(angle*Math.PI/180)*radius,Math.cos(angle*Math.PI/180)*radius],drift=(Number(launch.drift??.5)-.5)*4;
    return {version:VERSION,calibrated:false,sprayDegrees:angle,landing:point,firstTouchPoint:[point[0]+drift,point[1]],groundAt:(physical.depth==='deep'?8:6)+(Number(launch.height??.5)-.5)*2,source:{launch:copy(launch),physicalIdentity:physical.identity}};
  }
  function admit(input){
    const s=copy(input);check(s.matchId&&s.paIdentity?.startsWith(s.matchId+'|')&&s.pitch?.pitchId&&s.physical?.identity,'original PA/pitch/physical');
    check(Number.isFinite(s.seed)&&Number.isFinite(s.cursor)&&s.before.outs>=0&&s.before.outs<3&&s.before.runners.length===3
      &&!s.before.runners.includes(s.batterId)&&new Set(s.before.runners.filter(Boolean)).size===s.before.runners.filter(Boolean).length,'initial state');
    check(s.actors.length===9&&new Set(s.actors.map(a=>a.id)).size===9&&new Set(s.actors.map(a=>a.position)).size===9,'active roster');
    for(const a of s.actors)check(P.positions[a.position]&&Number.isFinite(a.speed)&&['fielding','catching','reaction','range','throwing','arm'].every(k=>Number.isFinite(a.capabilities[k])),'actor capability');
    check(s.actors.some(a=>a.id===s.primaryId&&['LF','CF','RF'].includes(a.position)),'actual primary');
    check(s.runners.length===s.before.runners.filter(Boolean).length&&s.runners.every(r=>s.before.runners[r.origin-1]===r.id&&Number.isFinite(r.speed)),'runner origin');
    for(const r of s.runners)check(['hold','return','tag','early','advance'].includes(r.intent.mode)&&Number.isFinite(r.intent.lead??0)
      &&Number.isFinite(r.speed)&&r.speed>=0&&r.speed<=20&&(!['hold','tag'].includes(r.intent.mode)||!(r.intent.lead>0)),'runner intent');
    for(const v of [...Object.values(s.draws||{}),...Object.values(s.launch||{})])check(Number.isFinite(v)&&v>=0&&v<=1,'execution/launch sample');
    const ci=s.catchInput;
    check(ci&&hash(ci.physicalTruth)===hash(s.physical)&&ci.capabilities.defenderId===s.primaryId&&Number.isFinite(s.catchRoll)&&s.catchRoll>=0&&s.catchRoll<=1,'original catch input');
    check(hash(Secure.resolveReach({...ci,roll:ci.reachResult.variationEvidence.roll}))===hash(ci.reachResult),'original reach replay');
    s.version=VERSION;s.identity=s.pitch.pitchId+'|fly-retouch';s.geometry=geometry(s.physical,s.launch);s.digest=hash(s);return s;
  }
  function validateSource(s){const c=copy(s);delete c.digest;check(s.version===VERSION&&s.digest===hash(c),'source digest');check(hash(s)===hash(admit(Object.fromEntries(Object.entries(c).filter(([k])=>!['version','identity','geometry'].includes(k))))),'source geometry');return s;}
  function runnerPaths(s,ball){
    const inputs=[...s.runners,{id:s.batterId,origin:0,speed:s.batterSpeed,intent:{mode:'advance',steps:1,cornerOffset:s.batterCornerOffset||0}}];
    return inputs.map(r=>{
      const mode=r.intent.mode,speed=1+.12*r.speed,lead=Math.max(0,r.intent.lead||0),at=ball.firstTouchAt??s.geometry.groundAt;
      const originPoint=r.origin===0?P.bases.home:P.bases[names[r.origin-1]],nextPoint=P.bases[names[r.origin]],length=dist(originPoint,nextPoint);
      check(lead<=length,'initial lead exceeds bounded base path');
      const initialPoint=originPoint.map((v,i)=>v+(nextPoint[i]-v)*lead/length);
      const path={id:r.id,origin:r.origin,mode,speed:r.speed,lead,initialPoint,touches:[],passes:[],departureAt:null,returnAt:null,homeAt:null,finalBase:r.origin,retouchRequired:ball.caught&&r.origin>0,retouchSatisfied:false};
      if(r.origin===0&&ball.caught)return {...path,retiredBatter:true,finalBase:null};
      if(r.origin>0&&lead===0)path.touches.push({base:names[r.origin-1],time:0,point:originPoint,initial:true});
      if(ball.caught&&mode==='return'){
        path.departureAt=0;path.returnAt=at+.4+lead/speed;path.touches.push({base:names[r.origin-1],time:path.returnAt,point:P.bases[names[r.origin-1]],retouch:true});path.retouchSatisfied=true;return path;
      }
      if(mode==='hold'||ball.territory==='foul'&&!ball.caught){path.retouchSatisfied=true;return path;}
      let clock=ball.caught?(['early','advance'].includes(mode)?0:at):0;
      path.departureAt=clock;path.retouchSatisfied=!ball.caught||clock>=at;
      const steps=ball.caught?Math.min(4-r.origin,Number(r.intent.steps)||1):Math.min(4-r.origin,Math.max(1,Number(r.intent.steps)||1));
      let from=initialPoint;
      for(let n=1;n<=steps;n++){
        const base=names[r.origin+n-1],point=P.bases[base],offset=n<steps||base==='first'&&r.origin===0?Number(r.intent.cornerOffset)||0:0;
        const actual=[point[0]+offset,point[1]],touch=dist(actual,point)<=P.baseTouchRadius;
        clock+=dist(from,actual)/speed;
        path.passes.push({base,time:clock,point:actual,touched:touch});if(touch)path.touches.push({base,time:clock,point:actual});
        path.finalBase=r.origin+n;if(base==='home'&&touch)path.homeAt=clock;from=actual;
      }
      return path;
    });
  }
  function actionsFor(s,raw=[]){return Actions.createActionFacts({playIdentity:s.identity,physicalIdentity:s.physical.identity,sourceAuthority:VERSION,actions:raw});}
  function append(r,a,type,status,time,dependsOn=[],extra={}){
    const id=r.source.identity+'|action|'+(r.actions.length+1);r.actions.push({actorId:a.id,actorPosition:a.position,type,status,time,dependsOn,...extra});return id;
  }
  function forceAt(r){let f=Force.buildInitialLiveBallForceChain({runners:r.source.before.runners,batterRunnerId:r.source.batterId});if(r.ball.caught)f=Force.deriveForceChainAfterRetirements(f,[r.source.batterId]);for(const o of r.retirements)f=Force.deriveForceChainAfterRetirements(f,[o.runnerId]);return f;}
  function transport(r,base,runnerId){
    const s=r.source,from=s.actors.find(a=>a.id===r.possession.holderId),position={first:'1B',second:'2B',third:'3B',home:'C'}[base],to=s.actors.find(a=>a.position===position),target=P.bases[base];check(from&&to&&target,'transport actor/target');
    const draw=(key,a)=>Number.isFinite(s.draws?.[key])?s.draws[key]:unit(VERSION,s.pitch.pitchId,key,a.id),throwSample=draw('throw',from),receiveSample=draw('receive',to);
    const readyAt=reaction(to)+dist(P.positions[to.position],target)/move(to),flight=dist(r.possession.point,target)/(P.throwBase+P.throwArm*from.capabilities.arm);
    const release=Math.max(r.possession.time+P.releaseDelay,readyAt-flight),arrival=release+flight,throwMargin=from.capabilities.throwing+(throwSample-.5)*P.stageVariation-3,receiveMargin=to.capabilities.fielding+(receiveSample-.5)*P.stageVariation-2;
    const goodThrow=throwMargin>=0,received=goodThrow&&receiveMargin>=0;
    const thrown=append(r,from,'throw',goodThrow?'completed':'failed',arrival,[r.possession.actionId],{receiverId:to.id,targetBase:base,runnerId,releaseAt:release,throwSample,throwMargin});
    const receive=append(r,to,'receive',received?'completed':'failed',arrival+P.receiveDelay,[thrown],{runnerId,targetBase:base,receiveSample,receiveMargin,readyAt});
    let held=receive,at=arrival+P.receiveDelay;
    if(!received){at+=goodThrow?P.receiveRecovery:P.throwRecovery;held=append(r,to,'field','completed',at,goodThrow?[thrown]:[],{runnerId,targetBase:base,recoveryOf:receive,recoveryBallSource:thrown,ballControlled:true,point:target});}
    const t=at+P.tagDelay;r.possession={holderId:to.id,point:target,time:at,actionId:held};
    return {fromId:from.id,toId:to.id,base,runnerId,throwMargin,receiveMargin,goodThrow,received,release,ballAt:arrival,readyAt,controlledAt:at,terminalAt:t,nominalAt:arrival+P.receiveDelay+P.tagDelay,held,failedActionId:!goodThrow?thrown:!received?receive:null};
  }
  function retire(r,path,base,type,time,terminal,extra={}){
    if(r.retirements.some(o=>o.runnerId===path.id))return null;
    const force=forceAt(r),o={runnerId:path.id,targetBase:base,outType:type,order:time,sequence:r.retirements.length+1,terminalActionId:terminal,
      forceStateAtRetirement:{forceTargets:copy(force.forceTargets)},isBatterRunner:path.origin===0,beforeFirst:path.origin===0&&!path.touches.some(t=>t.base==='first'&&t.time<=time),originBase:path.origin,...extra};
    r.retirements.push(o);return o;
  }
  function contest(r,base,runnerId){
    const path=r.runners.find(p=>p.id===runnerId);check(path,'contest runner');const t=transport(r,base,runnerId),f=forceAt(r),forced=f.forceTargets[runnerId]===base;
    const touch=path.touches.find(p=>p.base===base&&!p.initial),arrival=touch?.time??Infinity,isBR=path.origin===0&&base==='first';
    const kind=forced||isBR?'baseTouch':'tag',type=isBR?'batterRunnerBeforeFirst':forced?'force':'nonForceTag';
    const terminal=append(r,r.source.actors.find(a=>a.id===t.toId),kind,'completed',t.terminalAt,[t.held],{runnerId,targetBase:base,ballControlled:true,point:P.bases[base]});
    const out=t.terminalAt<arrival&&!r.retirements.some(o=>o.runnerId===runnerId)&&!(path.mode==='hold'||path.mode==='return');
    if(out)retire(r,path,base,type,t.terminalAt,terminal);
    r.contests.push({...t,runnerAt:arrival===Infinity?null:arrival,out,forced,terminalActionId:terminal});
  }
  function execute(source,secure,route={}){
    const s=validateSource(source),primary=s.actors.find(a=>a.id===s.primaryId),g=s.geometry;
    check(secure?.physicalIdentity===s.physical.identity&&secure.defenderId===primary.id&&typeof secure.secured==='boolean','original secure owner');
    check(hash(secure)===hash(Secure.resolveSecure({...s.catchInput,roll:s.catchRoll})),'original secure replay');
    const arrival=reaction(primary)+dist(P.positions[primary.position],g.firstTouchPoint)/move(primary),touched=secure.attemptAvailable&&arrival<g.groundAt,stable=touched?arrival+P.secureDelay:null;
    const caught=!!(touched&&secure.secured&&stable<g.groundAt),landed=territory(touched?g.firstTouchPoint:g.landing),controlAt=caught?stable:Math.max(g.groundAt,arrival)+P.recoveryDelay+Math.max(0,-(secure.margin||0))*P.recoveryMargin;
    const r={version:VERSION,source:copy(s),phase:'appealWaiting',route:copy(route),ball:{firstTouchAt:touched?arrival:null,stableCatchAt:caught?stable:null,groundAt:g.groundAt,landedAt:caught?null:g.groundAt,
      caught,territory:landed,firstTouchPoint:g.firstTouchPoint,firstTouchFielderPoint:touched?[g.firstTouchPoint[0]+Math.sign(g.firstTouchPoint[0])*P.stanceOffset,g.firstTouchPoint[1]]:null,
      landing:g.landing,secure:copy(secure),forceReleased:caught,ballState:!caught&&landed==='foul'?'dead':'live'},actions:[],retirements:[],contests:[],appeals:[],window:{open:true,reason:null},possession:null};
    const field=append(r,primary,'field',caught?'completed':touched?'failed':'notAttempted',touched?arrival:g.groundAt,[],{firstTouchAt:touched?arrival:null,ballControlled:false,point:g.firstTouchPoint});
    let held;if(caught){held=append(r,primary,'catch','completed',stable,[field],{runnerId:s.batterId,targetBase:'batter',caughtBeforeGround:true,firstTouchAt:arrival,groundAt:g.groundAt,ballControlled:true,point:g.firstTouchPoint});}
    else held=append(r,primary,'field','completed',controlAt,[],{recoveryOf:field,ballControlled:true,point:g.landing});
    r.possession={holderId:primary.id,point:caught?g.firstTouchPoint:g.landing,time:controlAt,actionId:held};r.runners=runnerPaths(s,r.ball);
    if(caught)retire(r,r.runners.find(p=>p.origin===0),'batter','caughtBallOut',stable,held);
    if(r.ball.ballState==='dead'){r.window={open:false,reason:'uncaughtFoulDeadBall'};r.phase='ready';}
    else if(s.before.outs+r.retirements.length<3&&route.base&&route.runnerId&&!r.retirements.some(o=>o.runnerId===route.runnerId))contest(r,route.base,route.runnerId);
    r.actionFacts=actionsFor(s,r.actions);r.digest=hash(r);return r;
  }
  function validateReceipt(r){const c=copy(r);delete c.digest;check(r.version===VERSION&&r.digest===hash(c),'receipt digest');validateSource(r.source);check(hash(r.actionFacts)===hash(actionsFor(r.source,r.actions)),'action source');
    let expected=execute(r.source,r.ball.secure,r.route);
    if(r.appeals.length)for(const a of r.appeals)expected=appeal(expected,a.request);
    if(['ready','committed'].includes(r.phase)&&expected.phase==='appealWaiting')expected=appeal(expected,{close:true});
    if(r.phase==='committed')expected=finalize(expected);
    check(hash(expected)===hash(r),'execution/retouch/appeal source replay');return r;
  }
  function appeal(receipt,request){
    validateReceipt(receipt);const r=copy(receipt);delete r.digest;check(r.phase==='appealWaiting','appeal phase');
    if(!request||request.close){r.window={open:false,reason:'defenseDeclinedAppeal'};r.phase='ready';r.digest=hash(r);return r;}
    const path=r.runners.find(p=>p.id===request.runnerId);check(path&&names.includes(request.base),'appeal identity');
    check(!(r.window.blockedBases||[]).includes(request.base),'appeal right at base exhausted');
    check(!r.appeals.some(a=>a.request.runnerId===request.runnerId&&a.request.base===request.base&&a.request.reason===request.reason),'duplicate appeal');
    if(r.source.appealObservation==='runnersStopped')r.possession.time=Math.max(r.possession.time,...r.runners.flatMap(p=>[p.returnAt||0,...p.passes.map(t=>t.time)]));
    const t=transport(r,request.base,request.runnerId),terminal=append(r,r.source.actors.find(a=>a.id===t.toId),'baseTouch','completed',t.terminalAt,[t.held],{runnerId:request.runnerId,targetBase:request.base,ballControlled:true,formalAppealIntent:request.intent===true,appealReason:request.reason,point:P.bases[request.base]});
    const early=r.ball.caught&&path.departureAt!==null&&path.departureAt<r.ball.firstTouchAt&&request.base===names[path.origin-1]
      &&!(path.returnAt!==null&&path.returnAt<=t.terminalAt);
    const missed=path.passes.find(p=>p.base===request.base&&!p.touched&&p.time<=t.terminalAt);
    const valid=r.window.open&&request.intent===true&&t.goodThrow&&t.received&&r.ball.ballState==='live'&&!r.retirements.some(o=>o.runnerId===path.id)
      &&(request.reason==='earlyLeave'?early:request.reason==='missedBase'?!!missed:false);
    let out=null;if(valid){const chain=forceAt(r),type=path.origin===0&&request.base==='first'?'batterRunnerBeforeFirst':request.reason==='missedBase'&&chain.forceTargets[path.id]===request.base?'force':'retouchAppeal';
      out=retire(r,path,request.base,type,t.terminalAt,terminal,{appeal:true,appealReason:request.reason,missedBase:request.reason==='missedBase'});}
    r.appeals.push({request:copy(request),transport:t,valid,terminalActionId:terminal,retirement:out,reason:valid?'violationAndLawfulAppeal':!request.intent?'noExplicitIntent':!t.goodThrow||!t.received?'appealExecutionFailed':'noAppealableViolation'});
    const executionFailed=!t.goodThrow||!t.received;
    r.window={open:!executionFailed,reason:executionFailed?'defensiveErrorEndsAppealRight':valid?'appealCompletedOtherRightsOpen':'claimRejectedOtherBasesOpen',
      blockedBases:[...(r.window.blockedBases||[]),...(!valid?[request.base]:[])]};r.phase=executionFailed?'ready':'appealWaiting';r.actionFacts=actionsFor(r.source,r.actions);r.digest=hash(r);return r;
  }
  function runsFor(r,third){
    return r.runners.filter(p=>p.homeAt!==null).map(p=>{
      const ordered=r.retirements.slice().sort((a,b)=>a.order-b.order),effective=third?[...ordered.slice(0,Math.max(0,2-r.source.before.outs)),third]:ordered;
      const appealed=effective.find(o=>o.appeal&&o.runnerId===p.id),physicallyOut=r.retirements.find(o=>!o.appeal&&o.runnerId===p.id&&o.order<=p.homeAt);
      let reason=appealed?'runnerOutOnAppeal':physicallyOut?'runnerRetiredBeforeHome':'legalTouchBeforeThirdOut';
      if(!appealed&&!physicallyOut&&third){if(['force','batterRunnerBeforeFirst','caughtBallOut'].includes(third.outType))reason='thirdOutException';
        else if(third.appeal&&third.originBase>=p.origin)reason='precedingRunnerAppeal';else if(p.homeAt>=third.order)reason='homeNotBeforeThirdOut';}
      return {runnerId:p.id,homeAt:p.homeAt,originBase:p.origin,legal:reason==='legalTouchBeforeThirdOut',reason};
    });
  }
  function finalize(receipt){
    validateReceipt(receipt);const r=copy(receipt);delete r.digest;check(r.phase==='ready'&&!r.window.open,'appeal window not closed');
    const n=3-r.source.before.outs,ordered=r.retirements.slice().sort((a,b)=>a.order-b.order),apparent=ordered[n-1]||null;
    let chosen=apparent;
    for(const candidate of ordered.slice(n).filter(o=>o.appeal))if(runsFor(r,candidate).filter(x=>x.legal).length<runsFor(r,chosen).filter(x=>x.legal).length)chosen=candidate;
    const official=ordered.slice(0,n);if(chosen&&chosen!==apparent)official[n-1]=chosen;
    r.officialRetirements=official.map((o,i)=>({...o,sequence:i+1}));r.apparentThirdOut=apparent;r.selectedThirdOut=chosen;r.favorableFourthOut=!!(chosen&&chosen!==apparent);
    r.scoringAttempts=runsFor(r,chosen);r.scoringRunnerIds=r.scoringAttempts.filter(x=>x.legal).map(x=>x.runnerId);r.outsAfter=Math.min(3,r.source.before.outs+r.officialRetirements.length);
    const retired=new Set(r.officialRetirements.map(o=>o.runnerId)),bases=[null,null,null];
    r.runnerChanges=[];for(const p of r.runners){const out=r.retirements.some(o=>o.runnerId===p.id),scored=r.scoringRunnerIds.includes(p.id),to=out?'out':scored?'home':p.finalBase===4?'invalidatedHome':p.finalBase;
      r.runnerChanges.push({runnerId:p.id,from:p.origin||'batter',to,retired:out,officialRetirement:retired.has(p.id),scored,arrivalAt:p.homeAt,basis:VERSION});
      if(r.outsAfter<3&&!out&&!scored&&p.finalBase>0&&p.finalBase<4){check(!bases[p.finalBase-1],'runner destination collision');bases[p.finalBase-1]=p.id;}}
    r.runnersAfter=r.outsAfter===3?[null,null,null]:bases;r.defensiveAttribution=Actions.projectDefensiveAttribution(r.actionFacts,r.officialRetirements);
    const primary=r.source.actors.find(a=>a.id===r.source.primaryId),reference={...primary,speed:5,capabilities:{...primary.capabilities,range:5,reaction:5}},g=r.source.geometry;
    r.ordinary={policy:'ordinary-fly-effort-v0.1',calibrated:false,referenceAbility:5,referenceSpeed:5,arrivalAt:reaction(reference)+dist(P.positions[primary.position],g.firstTouchPoint)/move(reference)};
    r.ordinary.catchable=r.ordinary.arrivalAt+P.secureDelay<g.groundAt;
    r.runnerActionFacts=r.runners.flatMap(p=>p.touches.map(t=>({runnerId:p.id,...t,executed:!r.retirements.some(o=>o.runnerId===p.id&&o.order<t.time),authority:'originalRunnerIntent+continuousCoarsePath'})));
    r.phase='committed';r.digest=hash(r);return r;
  }
  return {VERSION,PARAMETERS:P,hash,geometry,territory,admit,validateSource,execute,appeal,finalize,validateReceipt};
});
