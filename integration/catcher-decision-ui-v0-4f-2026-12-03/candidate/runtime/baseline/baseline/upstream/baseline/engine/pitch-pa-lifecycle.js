(function(root,factory){
  const dep=(name,file)=>root[name]||(typeof module==='object'&&module.exports&&typeof require==='function'?require('./'+file):null);
  const api=factory(dep('DefensiveRunnerThrowSettlementFoundation','defensive-runner-throw-settlement-foundation.js'),dep('DefensiveDecisionThrowFoundation','defensive-decision-throw-foundation.js'));
  root.PitchPALifecycle=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='undefined'?this:globalThis,function(Timing,Actions){
  'use strict';
  const VERSION='pitch-pa-lifecycle-v0.1',copy=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const assert=(ok,why)=>{if(!ok)throw Error('PITCH_PA_INVALID:'+why);};
  const hash=x=>{let h=2166136261;for(const c of JSON.stringify(x)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h>>>0).toString(16).padStart(8,'0');};
  const unit=(...x)=>parseInt(hash(x),16)/4294967296;
  const PARAMS={version:VERSION,calibrated:false,tipFraction:.12,contactAt:0,catchAt:.14,groundAt:.4,
    secureDemand:2.5,secureVariation:2,release:.4,throwBase:2.8,throwArm:.18,receive:.25,tag:.25,
    positions:{C:[0,0],P:[0,5],'1B':[7,8],'2B':[4,12],'3B':[-7,8]},bases:{first:[8,8],second:[0,16],third:[-8,8]},tie:'runnerSafe'};
  function foul({paIdentity,pitch,foulSample,foulRate,receiver,policy}){
    assert(pitch?.pitchId&&pitch.paIdentity===paIdentity&&foulSample>=0&&foulSample<foulRate,'foul original source');
    const tip=policy===VERSION&&foulSample/foulRate<PARAMS.tipFraction;
    let reception=null;
    if(tip){
      assert(receiver?.id&&receiver.position==='C'&&['fielding','catching'].every(k=>Number.isFinite(receiver.capabilities?.[k])),'foul reception missing');
      const sample=unit(VERSION,paIdentity,pitch.pitchId,receiver.id),c=receiver.capabilities;
      // The existing secure formula and demand are retained, under a distinct
      // contact owner: this is never submitted as an uncaught pitched strike.
      const margin=Math.round((.8*c.catching+.2*c.fielding-2.5+(.5-sample)*2)*10000)/10000,caught=margin>=0;
      reception={identity:pitch.pitchId+'|tip-catch',catcherId:receiver.id,receiver:copy(receiver),sample,margin,demand:2.5,
        caught,legallyCaught:caught,catchBeforeGround:caught,contactAt:0,catchAt:caught?.14:null,groundAt:.4,
        possession:{status:caught?'controlled':'loose',holderId:caught?receiver.id:null}};
    }
    const caught=!!reception?.legallyCaught,kind=caught?'foulTip':tip?'uncaughtTipContact':'ordinaryFoulUncaught';
    const receipt={version:VERSION,identity:pitch.pitchId+'|foul-contact',paIdentity,pitchId:pitch.pitchId,
      source:{pitch:copy(pitch),foulSample,foulRate,policy:policy||'legacyGroundFoul'},geometry:tip?'sharpDirectToCatcher':'uncaughtGroundFoul',
      reception,kind,ballState:caught?'live':'dead',runnersReturn:!caught,calibrated:false,consumedRng:false};
    receipt.digest=hash(receipt);return receipt;
  }
  function validateFoul(r){assert(r&&same(r,foul({...r.source,paIdentity:r.paIdentity,receiver:r.reception?.receiver})),'foul receipt/source');return true;}
  function runner(plan,observedSource){
    Timing=Timing||globalThis.DefensiveRunnerThrowSettlementFoundation;Actions=Actions||globalThis.DefensiveDecisionThrowFoundation;
    const {source,before,actors,intent}=plan;assert(plan.version===VERSION&&plan.digest===hash({source,before,actors,intent,version:VERSION}),'runner plan digest');
    assert(['beforePitch','afterPitch'].includes(intent.phase)&&before.runners[intent.fromBase-1]===intent.runnerId,'runner source');
    assert(intent.fromBase===2&&intent.targetBase===3,'bounded runner topology');
    const sender=actors.find(a=>a.position===(intent.phase==='beforePitch'?'P':'C')),receiver=actors.find(a=>a.position==='3B'),r=actors.find(a=>a.id===intent.runnerId);
    assert(sender&&receiver&&r&&Number.isFinite(r.speed),'active runner actors');
    const target=intent.phase==='beforePitch'?PARAMS.bases.second:PARAMS.bases.third,from=PARAMS.positions[sender.position];
    // A pickoff to second needs the actual second-base receiver, not 3B.
    const targetReceiver=intent.phase==='beforePitch'?actors.find(a=>a.position==='2B'):receiver;
    assert(targetReceiver&&sender.id!==targetReceiver.id,'runner receiver');
    const sample=unit(VERSION,source.pitch.pitchId,intent.phase),sc=sender.capabilities,rc=targetReceiver.capabilities;
    let receptionSource={kind:'pitcherPossessionBeforeRelease',holderId:sender.id};
    if(intent.phase==='afterPitch'){
      if(observedSource?.kind==='recordedThirdStrike'){
        const proof=observedSource.proof,e=proof?.execution;assert(e?.caught&&e.catchBeforeGround&&e.pitchIdentity===source.pitch.pitchId&&e.catcherId===sender.id,'original strike reception');receptionSource=copy(observedSource);
      }else{
        assert(!source.pitch.groundContact?.beforePlate,'runner reception unclosed');
        const c=sender.reception?.capabilities||sc,catching=c.catching??c.fielding,s=unit(VERSION,source.pitch.pitchId,'livePitchReception');
        const margin=Math.round((.8*catching+.2*c.fielding-2.5+(.5-s)*2)*10000)/10000;
        assert(margin>=0,'runner reception unclosed');
        receptionSource={kind:'countLivePitchReception',identity:source.pitch.pitchId+'|live-reception',catcherId:sender.id,pitchIdentity:source.pitch.pitchId,
          capabilities:copy(c),sample:s,margin,demand:2.5,caught:true,catchBeforeGround:true,catchAt:.14,consumedRng:false};
        if(observedSource)assert(same(observedSource,receptionSource),'live reception source');
      }
    }
    const throwMargin=.8*sc.throwing+.2*sc.arm-3+(.5-sample)*2;
    const receiveMargin=.8*rc.fielding+.2*rc.reaction-2+(.5-sample)*2;
    const station=PARAMS.positions[targetReceiver.position],readyAt=Math.max(.5,1.5-.07*rc.reaction)+Math.hypot(station[0]-target[0],station[1]-target[1])/(1+.12*targetReceiver.speed+.06*rc.range);
    const start=intent.phase==='afterPitch'?.14:0,release=Math.max(start+PARAMS.release,readyAt-.1),ballAt=release+Math.hypot(from[0]-target[0],from[1]-target[1])/(PARAMS.throwBase+PARAMS.throwArm*sc.arm);
    const receiveAt=ballAt+PARAMS.receive,tagAt=receiveAt+PARAMS.tag;
    const runnerAt=intent.phase==='beforePitch'?intent.lead/(1+.12*r.speed):Timing.deriveRunnerArrival({speed:r.speed,startQuality:'normalStart',movementProgress:'early'}).relativeArrival;
    assert(Number.isFinite(runnerAt)&&runnerAt>=0,'runner timing');
    const controlled=throwMargin>=0&&receiveMargin>=0,out=controlled&&tagAt<runnerAt,identity=source.pitch.pitchId+'|runner|'+intent.phase;
    assert(controlled,'runner delivery unclosed; recovery owner required');
    const actions=[],add=(a,type,status,time,dependsOn=[])=>{const identityRef=identity+'|action|'+(actions.length+1);actions.push({identity:identityRef,actorId:a.id,actorPosition:a.position,type,status,time,dependsOn,targetBase:intent.phase==='beforePitch'?'second':'third',runnerId:intent.runnerId,ballControlled:status==='completed'});return identityRef;};
    const held=add(sender,'field','completed',start),thrown=add(sender,'throw',throwMargin>=0?'completed':'failed',ballAt,[held]);
    const received=add(targetReceiver,'receive',controlled?'completed':'failed',receiveAt,[thrown]);
    const tagged=add(targetReceiver,'tag',controlled?'completed':'notAttempted',tagAt,[received]);
    const retirements=out?[{runnerId:intent.runnerId,outType:'nonForceTag',targetBase:intent.phase==='beforePitch'?'second':'third',sequence:1,order:tagAt,terminalActionId:tagged}]:[];
    const actionFacts=Actions.createActionFacts({playIdentity:identity,physicalIdentity:source.pitch.pitchId,sourceAuthority:VERSION,actions});
    return {version:VERSION,identity,source:copy(source),plan:copy(plan),receptionSource,calibrated:false,consumedRng:false,throwMargin,receiveMargin,
      timing:{pitchReleased:intent.phase!=='beforePitch',PACompletionAt:.14,readyAt,release,ballAt,receiveAt,tagAt,runnerAt},out,
      actionFacts,retirements,defensiveAttribution:Actions.projectDefensiveAttribution(actionFacts,retirements)};
  }
  function planRunner(input){assert(['beforePitch','afterPitch'].includes(input.intent?.phase)&&input.intent.fromBase===2&&input.intent.targetBase===3,'runner intent');const p={source:copy(input.source),before:copy(input.before),actors:copy(input.actors),intent:copy(input.intent),version:VERSION};p.digest=hash(p);return p;}
  return {VERSION,PARAMS,hash,unit,foul,validateFoul,runner,planRunner};
});
