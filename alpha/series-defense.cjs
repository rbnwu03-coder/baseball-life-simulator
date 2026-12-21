'use strict';

const path=require('node:path');
const {baseline}=require('./series-roster.cjs');
const native=file=>require(path.join(baseline,'engine',file));
const Fly=native('batted-ball-fly-ball-defense.js');
const Timing=native('defensive-runner-throw-settlement-foundation.js');
const Mapping=native('batted-ball-outcome-mapping.js');
const Actions=native('defensive-decision-throw-foundation.js');
const sample=native('offensive-plate-approach.js').deterministicUnit;
const arrival=p=>Timing.deriveRunnerArrival({runnerId:p.id,speed:p.skills.baseRunning,startQuality:'normalStart'}).relativeArrival;
const outfield=['LF','CF','RF'],outfieldNames=['左外野手','中外野手','右外野手'];

// Outcomes outside the detailed catch and infield throw paths retain the
// original physical classifier. A classification alone earns no personal PO/A.
function resolve(m,truth,batter) {
  const defenseSide=m.half==='上'?'home':'away';
  const defense=m.rosters[defenseSide].lineup;
  const find=pos=>defense.find(p=>p.position===pos);
  const ground=truth.ballType==='groundBall',i=['leftSide','middle','rightSide'].indexOf(truth.direction);
  const f=find((ground?['3B','SS','2B']:outfield)[i]);
  const skill=(f.skills.range+f.skills.reaction+(ground?f.skills.throwing:f.skills.catching))/3;
  const roll=sample(truth.identity,'field-access')+(10-skill)*.024+(ground?(batter.skills.baseRunning-10)*.012:0);
  const play={physicalId:truth.identity,fielderId:f.id,position:f.position,ballType:truth.ballType,
    quality:truth.contactQuality,pace:truth.pace,direction:truth.direction,depth:truth.depth};
  if(truth.ballType==='flyBall' && truth.depth==='medium'){
    const opportunity=Fly.buildFlyBallCatchOpportunity({physicalTruth:truth,outs:m.outs,runners:m.runners,
      defenderContext:{defenderId:f.id,position:outfieldNames[i],...f.skills}});
    const caught=Fly.resolveFlyBallCatchExecution(opportunity);
    if(caught){
      play.catchResult=caught;play.catchWindow=opportunity.catchWindow.state;
      if(caught.caught)return {...play,kind:'catch',result:'out'};
      // A live ball after ground contact. Compare recovery/return to the runner,
      // using coarse relative time units shared with the existing arrival model.
      const returnAt=10+(truth.pace==='hard'?2:0)+(10-f.skills.range)*.18+(10-f.skills.throwing)*.12;
      const firstAt=arrival(batter);
      return {...play,kind:returnAt<firstAt?'throwFirst':'safe',returnAt,firstAt,
        result:returnAt<firstAt?'out':returnAt>firstAt*2?'double':'single'};
    }
  }
  const mapped=Mapping.resolveOfficialBallInPlayOutcome({physicalTruth:truth,rolls:{hit:Math.max(0,Math.min(.999999,roll))}});
  if(mapped.result!=='out'||!ground)return {...play,kind:mapped.result==='out'?'airOut':mapped.result==='homeRun'?'overFence':'safe',result:mapped.result};
  const firstAt=arrival(batter);
  const fieldAt=2+(10-f.skills.range)*.10+(10-f.skills.reaction)*.07+sample(truth.identity,'ground-pickup');
  const directAt=fieldAt+2.1+(10-f.skills.throwing)*.12;
  if(m.runners[0]&&m.outs<2){
    const offenseSide=m.half==='上'?'away':'home';
    const lead=m.rosters[offenseSide].lineup.find(p=>p.id===m.runners[0]);
    const pivot=find(f.position==='2B'?'SS':'2B');
    const secondAt=fieldAt+1.3+(10-f.skills.throwing)*.1;
    const relayAt=secondAt+2.4+(10-pivot.skills.throwing)*.12;
    if(secondAt<arrival(lead) && relayAt<firstAt)
      return {...play,kind:'doublePlay',result:'out',pivotId:pivot.id,secondAt,relayAt,firstAt};
  }
  return {...play,kind:directAt<firstAt?'throwFirst':'safe',result:directAt<firstAt?'out':'single',directAt,firstAt};
}
function record(m,pa,append){
  const play=pa.defense;
  if(!play || !['catch','throwFirst','doublePlay'].includes(play.kind))return;
  const common={type:'defensivePlay',batterId:pa.batterId,paId:pa.paId,physicalIdentity:play.physicalId,
    offenseTeam:pa.offenseTeam,fielderId:play.fielderId,playerPosition:play.position};
  if(play.kind==='catch'){
    append(m,{...common,catchResult:play.catchResult,outsCreated:1});return;
  }
  const defenseSide=m.half==='上'?'home':'away';
  const defense=m.rosters[defenseSide].lineup;
  const playIdentity=play.physicalId+'|infield-sequence', actions=[];
  const actor=id=>defense.find(a=>a.id===id);
  const add=(id,type,extra={})=>{
    const n=actions.length;
    actions.push({actorId:id,actorPosition:actor(id).position,type,status:'completed',
      dependsOn:n?[playIdentity+'|action|'+n]:[],...extra});
  };
  let holder=play.fielderId;
  add(holder,'field');
  for(const retirement of pa.thirdOutResolution.orderedRetirements){
    const target={runnerId:retirement.runnerId,targetBase:retirement.targetBase};
    const receiver=target.targetBase==='second'?play.pivotId:defense.find(p=>p.position==='1B').id;
    add(holder,'throw',{...target,receiverId:receiver});add(receiver,'receive',target);add(receiver,'baseTouch',target);
    holder=receiver;
  }
  const actionFacts=Actions.createActionFacts({playIdentity,physicalIdentity:play.physicalId,sourceAuthority:'exhibition-timed-throw',actions});
  const defensiveAttribution=Actions.projectDefensiveAttribution(actionFacts,pa.thirdOutResolution.orderedRetirements);
  append(m,{...common,actionFacts,defensiveAttribution});
}
module.exports={resolve,record};
