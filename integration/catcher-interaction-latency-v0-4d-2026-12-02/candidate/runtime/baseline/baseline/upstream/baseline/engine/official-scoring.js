(function (root, factory) {
  const api = factory(name => root[name] || (typeof require === 'function' ? require({BuntContinuationRealization:'./bunt-continuation-realization.js',ThirdStrikeContinuation:'./third-strike-continuation.js',DefensiveRunnerThrowSettlementFoundation:'./defensive-runner-throw-settlement-foundation.js'}[name]) : null));
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.OfficialScoring = api;
})(typeof globalThis === 'undefined' ? this : globalThis, function (dep) {
  'use strict';
  const VERSION='official-scoring-v0.1', POLICY='ordinary-effort-v0.1';
  const copy=x=>JSON.parse(JSON.stringify(x)), same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const assert=(ok,why)=>{if(!ok)throw Error('OFFICIAL_SCORING_INVALID:'+why);};
  const hash=x=>{let h=2166136261;for(const c of JSON.stringify(x)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(16).padStart(8,'0');};
  const id=(m,e)=>e.eventId||[m.id,Math.max(1,Number(e.inning)||1),e.half||'',Number(e.sequence)||0].join('|');
  const side=e=>e.offenseTeam||e.team||(e.half==='下'?'home':'away');
  const halfKey=e=>`${e.inning}|${e.half}`;
  const hit=r=>['single','double','triple','homeRun'].includes(r);
  const noAB=r=>['walk','hitByPitch','HBP','sacrificeHit','SH','sacrificeFly','SF'].includes(r);
  const bases=['first','second','third','home'];
  const sourceFacts=e=>Object.fromEntries(['eventId','sequence','type','inning','half','offenseTeam','team','batterId','pitcherId','runnerId','result','source','before','after','runnerChanges','scoringRunnerIds','thirdOutResolution','runsBattedIn','runnerProvenance','pitcherEarnedRunEligible','earnedRunStatus','flyRetouchIdentity','flyFoulContinuationIdentity','foulFlyErrorSource'].filter(k=>e[k]!==undefined).map(k=>[k,e[k]]));
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function pitcher(m,e) {
    const captured=m.scoringSourceContexts?.[id(m,e)];
    if(captured){assert(captured.gameId===m.id&&captured.seed===m.simulationSeed&&captured.sourceDigest===hash(sourceFacts(e)),'pitcher context source');return captured.pitcherId;}
    const trace=e.compressedOutcomeTrace?.identity;
    const traced=trace&&Object.keys(m.gameRecord.playerLines).find(pid=>trace.endsWith('|'+pid));
    const changed=(m.simulationLog||[]).some(x=>['playerEntry','positionChange','pitcherChange'].includes(x.type)&&['P','投手'].includes(x.playerPosition||x.position));
    return e.thirdStrikeContinuation?.source.pitcherId || e.thirdStrikeCatch?.pitcherId || e.thirdStrikeCatch?.input?.pitcherId || traced
      || e.compressedOutcomeTrace?.pitcherId || e.pitcherId
      || (!changed?m.rosters[side(e)==='home'?'away':'home'].lineup.find(a=>['P','投手'].includes(a.defensivePosition||a.position))?.id:null) || null;
  }
  // A deterministic reference comparison. No physical owner or RNG is invoked.
  function ordinaryBunt(r,target='first') {
    const p=dep('BuntContinuationRealization').PARAMETERS,point=p.bases[target],trajectory=r.trajectory;
    const speed=p.mobilityBase+5*p.mobilityWeight+5*p.rangeWeight;
    const arrival=(a,q)=>Math.max(.5,p.reactionBase-5*p.reactionWeight)+(a.position==='C'?p.catcherStanceDelay:0)+distance(p.positions[a.position],q)/speed;
    const a=r.actors.find(a=>a.id===r.primaryId),pop=trajectory.kind==='popBunt';
    let time=arrival(a,trajectory.landing),at=trajectory.landing;
    if(!pop)for(let t=p.step;t<=trajectory.movingUntil;t+=p.step){const q=trajectory.landing.map(v=>v*t/trajectory.movingUntil);if(arrival(a,q)<=t){time=t;at=q;break;}}
    const secure=Math.max(.15,p.secureBase-5*p.secureWeight),caught=pop&&time+secure<trajectory.groundAt;
    const controlAt=Math.max(pop?trajectory.groundAt:0,time)+secure;
    const natural={first:'1B',second:'2B',third:'3B',home:'C'}[target];
    const candidates=r.actors.filter(x=>x.id!==a.id&&(x.position===natural||(target==='first'&&['P','2B'].includes(x.position))||(target==='second'&&x.position==='SS')));
    candidates.sort((a,b)=>arrival(a,point)-arrival(b,point)+(a.position==='P'?-p.pitcherCoverPreference:0)-(b.position==='P'?-p.pitcherCoverPreference:0));
    const receiver=candidates[0];assert(receiver,'ordinary receiver');
    const carry=controlAt+distance(at,point)/speed+p.touchTime;
    const touchAt=a.position===natural&&carry<=controlAt+1.5?carry:
      Math.max(controlAt+p.releaseTime,arrival(receiver,point)-.1)+distance(at,point)/(p.throwSpeedBase+5*p.armWeight)+p.receiveTime+p.touchTime;
    const runnerId=target==='first'?r.before.batterId:r.before.runners[bases.indexOf(target)-1];
    const runner=r.runners.find(x=>x.id===runnerId);assert(runner,'ordinary target runner');
    const runnerAt=dep('DefensiveRunnerThrowSettlementFoundation').deriveRunnerArrival({speed:runner.speed,startQuality:pop?'brokenStart':'normalStart',movementProgress:'early'}).relativeArrival;
    return {policy:POLICY,calibrated:false,referenceCapability:5,referenceSpeed:5,target,primaryId:a.id,receiverId:receiver.id,controlAt,touchAt,runnerAt,caught,out:caught||touchAt<runnerAt};
  }
  function checkPhysical(m,pa,def) {
    const receipt=def?.settlementReceipt;
    if(!receipt)return null;
    const r=receipt.realization,model=dep(pa.thirdStrikeContinuation?'ThirdStrikeContinuation':'BuntContinuationRealization');
    const plain=copy(receipt);delete plain.digest;
    assert(receipt.status==='committed'&&receipt.source.matchId===m.id&&receipt.source.matchSeed===m.simulationSeed
      &&receipt.paEventId===id(m,pa)&&receipt.defensiveEventId===id(m,def)&&receipt.digest===model.hash(plain),'physical receipt identity/digest');
    assert(same(pa.before,receipt.before)||pa.thirdStrikeContinuation&&same(pa.before.runners,receipt.before.runners),'physical before');
    const snapshot=s=>({outs:s.outs,runners:s.runners,scores:s.scores});
    assert(same(snapshot(pa.after),snapshot(receipt.after))&&same(def.actionFacts,receipt.execution.actionFacts)&&same(def.execution,receipt.execution),'physical execution');
    const realization=copy(r);delete realization.digest;
    assert(r.digest===model.hash(realization)&&same(receipt.source,r.source),'realization digest');
    assert(same(model.execute(r,receipt.execution.routeId||receipt.execution.actionFacts.routeId||'thirdStrikeFirst'),receipt.execution),'physical actions');
    return receipt;
  }
  function ordinaryGround(e,def) {
    const truth=def?.contextSnapshot?.ballContext?.physicalTruth||e.physicalTruth;
    const actions=def?.actionFacts?.actions||[],field=actions.find(a=>a.type==='field'&&a.status==='failed'),receiver=actions.find(a=>a.type==='receive'&&a.actorPosition==='1B');
    const runner=def?.contextSnapshot?.runnerRealization?.batterRunner;
    const pace={weak:[6,1.4],moderate:[12,4.5],firm:[14,5.5],hard:[16,6.5]}[truth?.pace];
    const direction={leftSide:[-.707,.707],middle:[0,1],rightSide:[.707,.707]}[truth?.direction];
    if(truth?.ballType!=='groundBall'||truth.identity!==def.physicalIdentity||!field||!['P','2B','SS','3B'].includes(field.actorPosition)
      ||!receiver||receiver.actorId===field.actorId||runner?.runnerId!==e.batterId||!Number.isFinite(runner.speed)||!pace||!direction)return null;
    const p=dep('BuntContinuationRealization').PARAMETERS,landing=direction.map(v=>v*pace[0]),travelEnd=pace[0]/pace[1],speed=1.55;
    const arrival=(position,point)=>1+distance(p.positions[position],point)/speed;
    let at=arrival(field.actorPosition,landing),point=landing;
    for(let t=.25;t<=travelEnd;t+=.25){const q=landing.map(v=>v*t/travelEnd);if(arrival(field.actorPosition,q)<=t){at=t;point=q;break;}}
    const control=at+.25,goal=p.bases.first;
    const completedAt=Math.max(control+.45,arrival('1B',goal)-.1)+distance(point,goal)/3.7+.4;
    const runnerAt=10-Math.max(0,Math.min(20,runner.speed))*.45;
    return {policy:'ordinary-ground-effort-v0.1',calibrated:false,referenceCapability:5,referenceSpeed:5,physicalIdentity:truth.identity,
      pace:truth.pace,direction:truth.direction,referenceLanding:landing,referenceTravelEnd:travelEnd,referenceControlAt:control,
      referenceFirstTouchAt:completedAt,runnerAt,out:completedAt<runnerAt,fieldActorId:field.actorId,receiverId:receiver.actorId,
      fieldActionId:field.identity,runnerInput:copy(runner),authority:'scoring-only coarse trajectory policy; no historical actions generated'};
  }
  function classify(m,e,def) {
    const s={result:e.result,AB:noAB(e.result)?0:1,H:hit(e.result)?1:0,SH:['SH','sacrificeHit'].includes(e.result)?1:0,SF:['SF','sacrificeFly'].includes(e.result)?1:0,RBI:0,WP:0,PB:0,errors:[]};
    const out={eventId:id(m,e),kind:'PA',sourceDigest:hash(sourceFacts(e)),physicalDigest:def?hash(def):null,status:'final',policy:POLICY,classification:s,rules:[],reasons:[],missing:[],pitcherId:pitcher(m,e),defensiveEventId:def?id(m,def):null};
    const pending=(fields,reason)=>{out.status='pending';out.missing.push({fields,reason});for(const f of fields)if(f in s)s[f]=null;};
    const receipt=checkPhysical(m,e,def),r=receipt?.realization,x=receipt?.execution;
    const runs=e.scoringRunnerIds||[],ret=e.thirdOutResolution?.orderedRetirements||[];
    if(e.flyRetouchReceipt){
      const f=e.flyRetouchReceipt,plain=copy(f);delete plain.digest;
      assert(f.version==='fly-retouch-v0.1'&&f.phase==='committed'&&!f.window.open&&f.digest===hash(plain)
        &&f.source.matchId===m.id&&f.source.seed===m.simulationSeed&&f.source.paIdentity===e.paIdentity
        &&(!def||def.flyRetouchReceipt?.digest===f.digest),'fly receipt/source');
      out.policy='ordinary-fly-effort-v0.1';out.rules=['6.15','10.8','11.1','16.2','16.5.2','16.6','17.3'];
      out.ordinaryEffort=copy(f.ordinary);out.abstraction='original-pitch+fly-retouch-v0.1';
      const batterOut=f.officialRetirements.some(o=>o.runnerId===e.batterId),errors=[];
      const recoveredForce=f.officialRetirements.some(o=>['force','batterRunnerBeforeFirst'].includes(o.outType));
      if(!f.ball.caught&&f.ball.territory==='fair'&&f.ordinary.catchable&&!batterOut&&!recoveredForce){
        const action=f.actionFacts.actions.find(a=>a.actorId===f.source.primaryId&&['failed','notAttempted'].includes(a.status)&&a.type==='field');
        if(action)errors.push({actorId:action.actorId,actionId:action.identity,stage:'field',preventedRunnerId:e.batterId,ordinaryOut:true});
      }
      for(const c of f.contests.filter(c=>c.failedActionId&&!c.out&&Number.isFinite(c.runnerAt)&&c.nominalAt<c.runnerAt)){
        const a=f.actionFacts.actions.find(a=>a.identity===c.failedActionId);assert(a,'fly failed actor');
        const extra=f.runners.find(p=>p.id===c.runnerId).finalBase>bases.indexOf(c.base)+1;
        if(a.type==='throw'&&f.officialRetirements.some(o=>o.outType==='caughtBallOut')&&!extra){out.reasons.push('17.3.5.3: failed double-play throw without extra advancement is not E');continue;}
        if(!errors.some(x=>x.actorId===a.actorId))errors.push({actorId:a.actorId,actionId:a.identity,stage:a.type,preventedRunnerId:c.runnerId,ordinaryOut:true,nominalCompletion:c.nominalAt});
      }
      s.errors=errors;out.errorRunnerIds=errors.map(a=>a.preventedRunnerId);
      const wouldScore=runnerId=>!f.contests.some(c=>c.runnerId===runnerId&&c.base==='home'&&c.nominalAt<f.runners.find(p=>p.id===runnerId).homeAt);
      const sf=e.before.outs<2&&runs.some(id=>wouldScore(id))&&(f.ball.caught||f.ordinary.catchable&&f.runners.some(p=>p.origin===3&&runs.includes(p.id)));
      const fc=!f.ball.caught&&f.officialRetirements.some(o=>o.runnerId!==e.batterId);
      s.H=!batterOut&&!fc&&!errors.some(a=>a.preventedRunnerId===e.batterId)?1:0;s.SH=0;s.SF=sf?1:0;s.AB=sf?0:1;
      s.result=sf?'sacrificeFly':batterOut?'out':fc?'fieldersChoice':s.H?'single':'error';s.RBI=runs.filter(id=>wouldScore(id)&&(!errors.some(a=>a.preventedRunnerId===id))&&(sf||s.H||fc&&f.officialRetirements.length<2)).length;
      out.noDoublePlay=f.officialRetirements.length>=2&&f.actionFacts.actions.some(a=>a.status==='failed'&&a.time>f.officialRetirements[0].order&&a.time<f.officialRetirements.at(-1).order);
      out.reasons.push('closed same-ball appeal window; actual legal runs and ordinary catch/contest counterfactual determine SF/RBI; candidate fourth out is not an extra recorded out');
    }else if(e.buntSettlementIdentity) {
      out.rules=['16.2','16.5.1','17.3'];
      if(!receipt){pending(['AB','H','SH','RBI','E'],'complete original bunt receipt missing');return out;}
      const first=ordinaryBunt(r),target=x.contest?ordinaryBunt(r,x.contest.targetBase):first;
      out.ordinaryEffort={first,target};
      const actions=x.actionFacts.actions,failed=actions.find(a=>['field','throw','receive'].includes(a.type)&&a.status==='failed');
      const actualOut=ret.some(a=>a.runnerId===e.batterId),frontOut=ret.some(a=>a.runnerId!==e.batterId);
      const benefits=x.contest&&!x.contest.out&&target.out;
      if(failed&&benefits)s.errors=[{actorId:failed.actorId,actionId:failed.identity,stage:failed.type,preventedRunnerId:x.contest.runnerId,ordinaryOut:true}];
      const intended=r.source.physicalTruth.paTacticalPlan?.selectedTacticalAction;
      const promoted=(e.runnerChanges||[]).some(c=>c.from!=='batter'&&((Number(c.to)>Number(c.from))||c.to==='home'));
      const unsuccessfulLead=!failed&&x.contest?.targetBase!=='first'&&!x.contest?.out&&first.out;
      const sh=intended==='sacrificeBunt'&&e.before.outs<2&&!x.physical.caughtBeforeGround&&!frontOut
        &&!s.errors.some(a=>a.preventedRunnerId!==e.batterId)&&promoted&&(actualOut||s.errors.length&&first.out||unsuccessfulLead);
      s.H=0;s.AB=sh?0:1;s.SH=sh?1:0;s.SF=0;
      s.result=sh?'sacrificeHit':actualOut?'out':s.errors.length?'error':frontOut||x.contest?.targetBase!=='first'&&first.out?'fieldersChoice':'single';
      if(s.result==='single')s.H=1;
      out.reasons.push(`intent=${intended}; advanced=${promoted}; frontOut=${frontOut}; ordinaryFirstOut=${first.out}; mechanicalBenefit=${!!(failed&&benefits)}; unsuccessfulLead=${unsuccessfulLead}`);
      out.errorRunnerIds=s.errors.map(a=>a.preventedRunnerId);
    } else if(e.thirdStrikeContinuation) {
      out.rules=['16.9','17.5','17.3'];s.H=0;s.SH=0;s.SF=0;s.AB=1;
      if(!receipt){pending(['WP','PB','E','RBI'],'complete original third-strike receipt missing');return out;}
      const actions=x.actionFacts.actions,failed=actions.find(a=>['throw','receive'].includes(a.type)&&a.status==='failed');
      if(failed&&x.contest&&!x.contest.out){
        const receive=actions.find(a=>a.type==='receive'),p=dep('ThirdStrikeContinuation').PARAMETERS;
        const nominal=receive?.time+(x.contest.force?p.touchDelay:p.tagDelay);
        if(Number.isFinite(nominal)&&nominal<x.contest.runnerArrivalAt){s.errors.push({actorId:failed.actorId,actionId:failed.identity,stage:failed.type,preventedRunnerId:x.contest.runnerId,ordinaryOut:true,nominalCompletion:nominal});out.errorRunnerIds=[x.contest.runnerId];}
      }
      const safe=r.intents.filter(i=>i.advance&&!(out.errorRunnerIds||[]).includes(i.id)
        &&(receipt.after.runners.includes(i.id)||runs.includes(i.id)));
      const firstAdvance=Math.min(...safe.map(i=>i.arrivalAt)),firstOut=Math.min(...ret.map(o=>o.order??Infinity));
      const benefit=safe.length>0&&firstAdvance<firstOut;
      const p=r.source.pitchEvent.pitch;
      const ordinary=p.groundContact?.beforePlate?false:p.pitchLocationClass==='competitiveStrike'?true:null;
      out.ordinaryEffort={policy:POLICY,calibrated:false,originalPitchId:p.pitchId,groundBeforePlate:!!p.groundContact?.beforePlate,ordinaryCatch:ordinary,firstAdvance:Number.isFinite(firstAdvance)?firstAdvance:null,firstOut:Number.isFinite(firstOut)?firstOut:null,benefit};
      if(benefit&&ordinary===null)pending(['WP','PB'],'pitch geometry/ordinary reception unknown');
      else if(benefit){s.WP=ordinary?0:1;s.PB=ordinary?1:0;}
      out.reasons.push(benefit?'uncontrolled pitch enabled advance before any actual out':'no pitch-attributable advance before first actual out');
    } else if(def?.scorerCompatibility?.status==='insufficientScorerFacts'&&e.result==='error') {
      out.rules=['16.2','17.3'];
      const ordinary=ordinaryGround(e,def);
      if(ordinary){
        out.ordinaryEffort=ordinary;s.result=ordinary.out?'error':'single';s.H=ordinary.out?0:1;
        if(ordinary.out){s.errors=[{actorId:ordinary.fieldActorId,actionId:ordinary.fieldActionId,stage:'field',preventedRunnerId:e.batterId,ordinaryOut:true}];out.errorRunnerIds=[e.batterId];}
        out.reasons.push('original failed field acquisition + declared ordinary-ground-effort-v0.1 comparison; physical error label unchanged');
      }else{
        pending(['H','E',...(runs.length?['RBI']:[])],'legacy acquisition lacks complete physical/actor/receiver/runner facts for ordinary policy');
        s.result='unknown';out.reasons.push('original physical error label retained; insufficient ordinary-effort inputs remain unknown');
      }
    } else {
      out.abstraction=e.resolutionMode==='compressedPlateAppearance'?'compressed-outcome-statistics-v0.1':'named-outcome-without-inferred-physics';
      out.rules=['16.2','16.5','16.9'];
      if(!['out','productiveOut','single','double','triple','homeRun','walk','hitByPitch','HBP','strikeout','error','fieldersChoice','sacrificeHit','sacrificeFly','SH','SF'].includes(e.result))pending(['AB','H','SH','SF','RBI'],'unsupported abstract outcome');
      if(e.result==='productiveOut')out.reasons.push('abstract productive out is AB; no sacrifice intent or outfield catch inferred');
      if(e.result==='error'){
        out.rules.push('17.3');
        const actor=def?.defensiveAttribution?.actors.find(a=>a.E>0);
        if(actor)s.errors=[{actorId:actor.actorId,stage:'legacyExplicitScorerFact',ordinaryOut:true,preventedRunnerId:e.batterId}];
        else pending(['E'],'abstract error owner missing');
        out.errorRunnerIds=[e.batterId];
      }
    }
    const ending=e.thirdOutResolution?.walkOffScoring;
    if(ending&&s.H===1&&e.result!=='homeRun'){
      assert(ending.sourceResult===e.result&&runs.includes(ending.winningRunnerId)&&ending.winningRunnerAdvance>0,'walk-off scoring source');
      const bases=Math.min(ending.batterBases,ending.winningRunnerAdvance);
      s.result=['single','double','triple'][bases-1];
      out.rules.push('16.4');out.reasons.push('named advancement owner; winning runner advance limits extra-base credit');
    }
    out.rules.push('16.6');
    const doublePlay=ret.length>=2&&ret.some(a=>a.outType==='force');
    if(runs.length&&!e.flyRetouchReceipt&&!e.thirdStrikeContinuation&&e.result!=='strikeout'&&!doublePlay){
      if(s.result==='unknown'||out.missing.some(g=>g.fields.includes('RBI')))s.RBI=null;
      else if(s.errors.length||s.result==='error'){
        // The supported one-base forced policy can prove this narrow exception.
        const third=e.before.runners[2],forced=e.before.runners.every(Boolean);
        s.RBI=e.before.outs<2&&forced&&runs.includes(third)&&!(out.errorRunnerIds||[]).includes(third)?1:0;
        out.reasons.push('error runs: only proven continuous forced run from third with <2 outs qualifies');
      }else if(['walk','hitByPitch','HBP'].includes(e.result))s.RBI=e.before.runners.every(Boolean)?runs.length:0;
      else s.RBI=runs.length;
    }
    const actions=receipt?.execution.actionFacts.actions||def?.actionFacts?.actions||[];
    const assists=[];
    for(const error of s.errors.filter(a=>a.stage==='receive'&&a.ordinaryOut)){
      const received=actions.find(a=>a.identity===error.actionId);
      for(const supplyId of received?.dependsOn||[]){const supply=actions.find(a=>a.identity===supplyId);
        if(supply?.type==='throw'&&supply.status==='completed'&&supply.actorId!==error.actorId&&!assists.some(a=>a.actorId===supply.actorId))
          assists.push({actorId:supply.actorId,throwActionId:supply.identity,errorActionId:error.actionId,ruleRef:'17.2.2.1'});
      }
    }
    if(assists.length){out.assists=assists;out.rules.push('17.2.2.1');}
    if(e.foulFlyErrorSource){
      const original=m.simulationLog.find(x=>id(m,x)===e.foulFlyErrorSource.eventRef);
      assert(original?.flyRetouchReceipt?.ball.ballState==='dead'&&original.flyRetouchReceipt.ordinary.catchable,'foul error prolongation source');
      out.errorRunnerIds=[...new Set([...(out.errorRunnerIds||[]),e.batterId])];out.rules.push('18.3.3.1.2');
    }
    return out;
  }
  // Reconstruction has separate virtual bases; never changes the live match.
  function earnedRuns(m,events,entries) {
    const groups=new Map(),byPA=new Map(entries.map(x=>[x.eventId,x]));
    for(const e of events){if(!groups.has(halfKey(e)))groups.set(halfKey(e),[]);groups.get(halfKey(e)).push(e);}
    const results=[];
    for(const [key,es] of groups){
      const pas=es.filter(e=>e.type==='plateAppearance'),runs=es.filter(e=>e.type==='run');if(!runs.length)continue;
      const ownRunner=e=>['runnerOut','caughtStealing'].includes(e.type)&&e.runnerExecution?.version==='pitch-pa-lifecycle-v0.1';
      const boundary=es.find(e=>['halfInningEnd','gameEnd','walkOff'].includes(e.type)||(e.type==='plateAppearance'||ownRunner(e))&&e.after?.outs===3),closed=!!boundary;
      const first=pas[0],responsibility=new Map(),unearned=new Set(),worlds=new Map(),trace=[];
      const repeated=new Set(pas.filter((e,i)=>pas.slice(0,i).some(p=>p.batterId===e.batterId)).map(e=>e.batterId));
      if(first)first.before.runners.forEach(runner=>{if(runner){const origin=m.scoringInitialContext?.half===key?m.scoringInitialContext.runners?.find(x=>x.runnerId===runner):null;responsibility.set(runner,origin?.pitcherId||null);if(origin?.earnedEligible===false)unearned.add(runner);}});
      // Placed runners are explicitly represented by the project rule marker or
      // side-change snapshot, not fabricated prior PAs or actual fielding E.
      if(first&&first.inning>m.regulationInnings&&m.rules?.extraInningTiebreak?.enabled){
        first.before.runners.filter(Boolean).forEach(runner=>unearned.add(runner));
      }
      function advance(w,n,batter,batterBase){
        const next=[null,null,null];for(let i=2;i>=0;i--)if(w.bases[i]){if(i+n>=3)w.scored.add(w.bases[i]);else next[i+n]=w.bases[i];}
        if(batter){if(batterBase===4)w.scored.add(batter);else next[batterBase-1]=batter;}w.bases=next;
      }
      for(const e of es.filter(e=>e.type==='plateAppearance'||ownRunner(e))){
        if(ownRunner(e)){
          for(const w of worlds.values())if(w.outs<3&&w.bases.includes(e.runnerId)){w.outs++;w.bases=w.bases.map(r=>r===e.runnerId?null:r);}
          trace.push({eventId:id(m,e),independentRunnerOut:e.runnerId,worlds:[...worlds].map(([pitcherId,w])=>({pitcherId,virtualOuts:w.outs,virtualBases:w.bases.slice(),scored:[...w.scored],uncertain:w.uncertain}))});continue;
        }
        const entry=byPA.get(id(m,e)),c=entry.classification,pid=entry.pitcherId;
        if(!worlds.has(pid))worlds.set(pid,{outs:e.before.outs,bases:e.before.runners.slice(),scored:new Set(),uncertain:!pid,entryEventId:entry.eventId});
        responsibility.set(e.batterId,pid);
        const retired=e.thirdOutResolution?.orderedRetirements||[];
        // A FC replacing an inherited runner carries that runner's responsibility.
        const replaced=retired.find(a=>a.runnerId!==e.batterId);
        if(c.result==='fieldersChoice'&&replaced&&e.after.runners.includes(e.batterId))responsibility.set(e.batterId,responsibility.get(replaced.runnerId)||null);
        const removed=new Set(entry.errorRunnerIds||[]);
        if(c.result==='error')removed.add(e.batterId);
        if(c.PB===1&&e.thirdStrikeContinuation?.realization.eligible)removed.add(e.batterId);
        for(const w of worlds.values())if(w.outs<3){
          if(entry.status==='pending'&&entry.missing.some(g=>g.fields.some(f=>['H','E','WP','PB'].includes(f))))w.uncertain=true;
          if(e.flyRetouchReceipt){
            const f=e.flyRetouchReceipt;
            for(const run of f.scoringAttempts.filter(a=>a.legal&&w.bases.includes(a.runnerId)&&!removed.has(a.runnerId))){
              const beforeHome=retired.filter(a=>a.order<run.homeAt&&(a.runnerId===e.batterId||w.bases.includes(a.runnerId))).length;
              const wouldOut=entry.classification.errors.filter(a=>a.ordinaryOut&&!retired.some(o=>o.runnerId===a.preventedRunnerId)
                &&(a.preventedRunnerId===e.batterId||w.bases.includes(a.preventedRunnerId))
                &&(a.nominalCompletion??f.ordinary.arrivalAt+.25)<run.homeAt).length;
              if(w.outs+beforeHome+wouldOut<3)w.scored.add(run.runnerId);
            }
          }
          let added=0;
          for(const a of retired){if(a.runnerId===e.batterId||w.bases.includes(a.runnerId)){added++;w.bases=w.bases.map(r=>r===a.runnerId?null:r);}}
          for(const runner of removed){unearned.add(runner);if(!retired.some(a=>a.runnerId===runner)&&(runner===e.batterId||w.bases.includes(runner))){added++;w.bases=w.bases.map(r=>r===runner?null:r);}}
          if(w.outs+added<3){
            if(hit(c.result))advance(w,{single:1,double:2,triple:3,homeRun:4}[c.result],e.batterId,{single:1,double:2,triple:3,homeRun:4}[c.result]);
            else if(['walk','hitByPitch','HBP'].includes(c.result)){
              if(w.bases[0]){if(w.bases[1]){if(w.bases[2])w.scored.add(w.bases[2]);w.bases[2]=w.bases[1];}w.bases[1]=w.bases[0];}w.bases[0]=e.batterId;
            }else if(e.buntSettlementIdentity||e.thirdStrikeContinuation&&c.PB!==1){
              // One-base force/loose-ball policy; derive progress from original
              // intent, applying it to virtual locations rather than live bases.
              const moving=new Set((e.runnerChanges||[]).filter(a=>Number(a.to)>Number(a.from)||a.to==='home').map(a=>a.runnerId));
              const next=w.bases.slice();for(let i=2;i>=0;i--)if(w.bases[i]&&moving.has(w.bases[i])){next[i]=null;if(i===2)w.scored.add(w.bases[i]);else if(!next[i+1])next[i+1]=w.bases[i];else w.uncertain=true;}w.bases=next;
              if(e.after.runners.includes(e.batterId)&&!removed.has(e.batterId)){const destination=e.after.runners.indexOf(e.batterId);if(!w.bases[destination])w.bases[destination]=e.batterId;else w.uncertain=true;}
            }else {
              for(const a of [...(e.runnerChanges||[])].sort((a,b)=>Number(b.from)-Number(a.from))){if(a.from==='batter'||a.to==='out'||a.to==='halfInningEnd')continue;const at=w.bases.indexOf(a.runnerId);if(at<0)continue;
                const change=(a.to==='home'?4:Number(a.to))-Number(a.from);if(change>0){w.bases[at]=null;const to=at+change;if(to>=3)w.scored.add(a.runnerId);else if(!w.bases[to])w.bases[to]=a.runnerId;else w.uncertain=true;}}
              if(c.result==='fieldersChoice'&&e.after.runners.includes(e.batterId)&&!removed.has(e.batterId)){
                const at=e.after.runners.indexOf(e.batterId);if(!w.bases[at])w.bases[at]=e.batterId;else w.uncertain=true;
              }
            }
          }
          w.outs=Math.min(3,w.outs+added);
        }
        trace.push({eventId:entry.eventId,worlds:[...worlds].map(([pitcherId,w])=>({pitcherId,entryEventId:w.entryEventId,virtualOuts:w.outs,virtualBases:w.bases.slice(),scored:[...w.scored],uncertain:w.uncertain})),removed:[...removed]});
      }
      for(const e of runs){
        const exempt=e.pitcherEarnedRunEligible===false||e.runnerProvenance?.origin==='extraInningTiebreak'||unearned.has(e.runnerId);
        const pid=responsibility.get(e.runnerId)||null;
        const w=worlds.get(pid),linked=pas.some(p=>(p.scoringRunnerIds||[]).includes(e.runnerId));
        const known=!repeated.has(e.runnerId)&&(exempt||!!w&&!w.uncertain&&!!pid&&linked);
        const status=!closed?'pending':known?'final':'pending';
        const er=known?(exempt?0:w.scored.has(e.runnerId)?1:0):null;
        results.push({eventId:id(m,e),kind:'ER',sourceDigest:hash(sourceFacts(e)),half:key,status,pitcherId:pid||pitcher(m,e),responsibilityKnown:!!pid||exempt,
          receiptRef:id(m,e)+'|scoring|ER',revision:status==='final'?1:0,
          transition:status==='final'?{from:'pending',to:'final',boundaryRef:id(m,boundary),revision:1}:null,
          classification:{ER:status==='final'?er:null},rules:['18.3','18.4'],policy:POLICY,
          reason:!closed?'half-inning open':exempt?'error/PB origin, prolonged runner life, or explicit project tiebreak exemption':!known?'runner origin, runner-instance identity or reconstruction evidence missing':er?'scored in reconstruction without E/PB':'did not score before reconstructed third out',trace});
      }
    }
    return results;
  }
  function project(m) {
    assert(m?.id&&m.gameRecord?.gameId===m.id&&Number.isFinite(m.simulationSeed),'match identity');
    const events=m.simulationLog||[],refs=m.gameRecord.eventRefs;
    assert(new Set(refs.map(r=>r.eventId)).size===refs.length,'duplicate refs');
    for(const e of events.filter(e=>['plateAppearance','run','defensivePlay','playerRoutinePlay'].includes(e.type)))assert(refs.filter(r=>r.eventId===id(m,e)).length===1,'missing event ref');
    const entries=[],adjustments={};
    const add=(path,n)=>{if(n)adjustments[path]=(adjustments[path]||0)+n;};
    for(const e of events.filter(e=>e.type==='plateAppearance')){
      const physicalId=e.physicalIdentity||e.physicalTruth?.identity||e.officialBallInPlayOutcome?.physicalIdentity||e.battedBallPhysicalTruth?.identity;
      const candidates=events.filter(d=>d.sequence>e.sequence&&halfKey(d)===halfKey(e)
        &&(d.settlementReceipt?.paEventId===id(m,e)||d.defensiveAttribution&&(
          physicalId&&d.physicalIdentity===physicalId||d.batterId===e.batterId&&d.sequence===e.sequence+1)));
      // Meaningful-resolution and defensive-play events may describe one actor
      // ledger. Bind its physical ID, then use its first (stat-owning) ref.
      const next=candidates[0];
      if(next)for(const d of candidates)assert(d.actionFacts?.playIdentity===next.actionFacts?.playIdentity,'conflicting physical action ledgers');
      const entry=classify(m,e,next),c=entry.classification,bat=`playerLines/${e.batterId}/batting`,pid=entry.pitcherId;
      entries.push(entry);
      const pending=e.scoringClassification?.status==='pendingG3';
      for(const [field,old] of Object.entries({AB:pending?0:noAB(e.result)?0:1,H:hit(e.result)?1:0,SH:['SH','sacrificeHit'].includes(e.result)?1:0,SF:['SF','sacrificeFly'].includes(e.result)?1:0,RBI:Number(e.runsBattedIn)||0}))add(`${bat}/${field}`,(c[field]??0)-old);
      if(pending&&entry.status==='final')add(`${bat}/unclassifiedPA`,-1);
      add(`totals/${side(e)}/hits`,(c.H??0)-(hit(e.result)?1:0));
      for(const [field,result] of [['doubles','double'],['triples','triple'],['HR','homeRun']])
        add(`${bat}/${field}`,Number(c.result===result)-Number(e.result===result));
      if(pid){add(`playerLines/${pid}/pitching/H`,(c.H??0)-(hit(e.result)?1:0));add(`playerLines/${pid}/pitching/WP`,c.WP||0);}
      const catcher=e.thirdStrikeContinuation?.realization.actors.find(a=>a.position==='C')?.id;
      if(catcher)add(`playerLines/${catcher}/defense/PB`,c.PB||0);
      const oldErrors=next?.defensiveAttribution?.actors.filter(a=>a.E)||[];
      for(const a of oldErrors)add(`playerLines/${a.actorId}/defense/E`,-a.E);
      const oldTeam=e.result==='error'&&e.scorerErrorOwner?.authority!=='defensiveActionAttribution'?1:next?.scorerFacts?oldErrors.reduce((n,a)=>n+a.E,0):0;
      add(`totals/${side(e)==='home'?'away':'home'}/errors`,c.errors.length-oldTeam);
      for(const a of c.errors)add(`playerLines/${a.actorId}/defense/E`,1);
      for(const a of entry.assists||[])add(`playerLines/${a.actorId}/defense/A`,Math.max(0,1-(next?.defensiveAttribution?.actors.find(x=>x.actorId===a.actorId)?.A||0)));
      if(entry.noDoublePlay)for(const a of next?.defensiveAttribution?.actors||[])if(a.DP)add(`playerLines/${a.actorId}/defense/DP`,-a.DP);
    }
    for(const e of events.filter(e=>e.type==='pitchCountResolved'&&e.flyRetouchReceipt?.ball.ballState==='dead')){
      const f=e.flyRetouchReceipt,actor=f.source.primaryId,error=f.ordinary.catchable?1:0;
      entries.push({eventId:id(m,e),kind:'foulFly',sourceDigest:hash(sourceFacts(e)),physicalDigest:hash(f),status:'final',policy:'ordinary-fly-effort-v0.1',
        classification:{E:error,actorId:actor},rules:['17.3.1.2','17.3.2.2','17.3.2.5'],reasons:['uncaught foul prolongs same PA; no PA/AB/BF added'],missing:[]});
      if(error){add(`playerLines/${actor}/defense/E`,1);add(`playerLines/${actor}/defense/chances`,1);add(`totals/${side(e)==='home'?'away':'home'}/errors`,1);}
    }
    const ers=earnedRuns(m,events,entries);entries.push(...ers);
    for(const entry of ers){
      const e=events.find(e=>id(m,e)===entry.eventId),active=pitcher(m,e),path=`playerLines/${active}/pitching`;
      const oldPending=e.earnedRunStatus==='pendingG3'&&e.pitcherEarnedRunEligible!==false;
      const oldER=!oldPending&&e.pitcherEarnedRunEligible!==false&&e.source!=='error'?1:0;
      if(active){add(`${path}/ER`,-oldER);if(oldPending)add(`${path}/pendingER`,-1);}
      const owner=entry.pitcherId;
      if(owner){add(`playerLines/${owner}/pitching/ER`,entry.classification.ER||0);if(entry.status==='pending')add(`playerLines/${owner}/pitching/pendingER`,1);}
      if(owner&&active&&owner!==active&&entry.responsibilityKnown){add(`${path}/R`,-1);add(`playerLines/${owner}/pitching/R`,1);}
    }
    const unresolved=entries.filter(e=>e.status==='pending').map(e=>({eventId:e.eventId,kind:e.kind,missing:e.missing||[{fields:['ER'],reason:e.reason}]}));
    return {version:VERSION,policy:POLICY,calibrated:false,gameId:m.id,seed:m.simulationSeed,sourceContextsDigest:hash(m.scoringSourceContexts||{}),entries,adjustments,unresolved};
  }
  function apply(m,newEvent) {
    let input=m,contexts=m.scoringSourceContexts;
    if(newEvent&&['plateAppearance','run'].includes(newEvent.type)){
      const eventId=id(m,newEvent),active=m.rosters[side(newEvent)==='home'?'away':'home'].lineup.find(a=>['P','投手'].includes(a.defensivePosition||a.position));
      contexts={...contexts,[eventId]:{gameId:m.id,seed:m.simulationSeed,sourceDigest:hash(sourceFacts(newEvent)),pitcherId:active?.id||null}};
      input={...m,scoringSourceContexts:contexts};
    }
    const desired=project(input),old=m.gameRecord.officialScoring;
    if(old){assert(old.version===VERSION&&old.gameId===m.id&&old.seed===m.simulationSeed&&old.digest===hash(Object.fromEntries(Object.entries(old).filter(([k])=>k!=='digest'))),'saved scorer provenance');
      if(!newEvent)assert(old.statProof===hash({playerLines:m.gameRecord.playerLines,totals:m.gameRecord.totals,eventRefs:m.gameRecord.eventRefs}),'changed recorded statistics');
      for(const e of old.entries){const source=m.simulationLog.find(s=>id(m,s)===e.eventId);assert(source&&hash(sourceFacts(source))===e.sourceDigest,'changed original event');}
      for(const e of old.entries.filter(e=>e.kind==='ER'&&e.status==='final')){
        const next=desired.entries.find(n=>n.kind==='ER'&&n.eventId===e.eventId);
        const decision=x=>x&&[x.eventId,x.sourceDigest,x.status,x.pitcherId,x.classification,x.transition];
        assert(same(decision(next),decision(e)),'final ER decision cannot be revised');
      }
    }
    const record=copy(m.gameRecord);
    const change=(path,n)=>{const parts=path.split('/'),key=parts.pop();let o=record;for(const p of parts){assert(o[p]&&typeof o[p]==='object','stat owner');o=o[p];}const value=(o[key]||0)+n;assert(Number.isInteger(value)&&value>=0,'negative/invalid projection '+path);o[key]=value;};
    for(const [path,n] of Object.entries(old?.adjustments||{}))change(path,-n);
    for(const [path,n] of Object.entries(desired.adjustments))change(path,n);
    desired.statProof=hash({playerLines:record.playerLines,totals:record.totals,eventRefs:record.eventRefs});
    desired.digest=hash(desired);if(same(desired,old))return {status:'duplicate'};
    record.officialScoring=desired;m.gameRecord=record;if(contexts)m.scoringSourceContexts=contexts;return {status:'applied',unresolved:desired.unresolved.length};
  }
  function validate(m) {
    const saved=m.gameRecord?.officialScoring;if(!saved)return {status:'legacy',missing:'No scorer receipt; original record preserved'};
    const expected=project(m);expected.statProof=hash({playerLines:m.gameRecord.playerLines,totals:m.gameRecord.totals,eventRefs:m.gameRecord.eventRefs});expected.digest=hash(expected);assert(same(saved,expected),'saved receipt/source projection');
    return {status:'valid',unresolved:saved.unresolved.length};
  }
  return {VERSION,POLICY,hash,ordinaryBunt,ordinaryGround,classify,reconstructEarnedRuns:earnedRuns,project,apply,validate};
});
