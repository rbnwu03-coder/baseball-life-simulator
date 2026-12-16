'use strict';
// Admission bounds only; original Native rules/lifecycle own all state/results.
const {P,J}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult;
const VERSION='first-regulation-game/0.3-C',SAVE_FORMAT='professional-regulation-game-session-save/0.1',MAX_AUTOMATIC_PA=32,MAX_GAME_COMMANDS=593,MAX_EXTRA_INNINGS=0;
function inspect(match,receipts){
 const start=match.detailedHandoff?.frameAfter;P.check(start&&start.inning===1&&start.half==='上','REGULATION_HANDOFF_REQUIRED');
 const ordered=Object.values(receipts).sort((a,b)=>a.eventSequenceBefore-b.eventSequenceBefore),counts={'1:上':1};let automaticPA=0,transitionCount=0;
 P.check(ordered.length<=MAX_GAME_COMMANDS,'GAME_COMMAND_BOUND_EXCEEDED');
 for(const r of ordered){const q=r.request,f=q.expectedState,key=f.inning+':'+f.half;P.check(Number.isInteger(f.inning)&&f.inning>=1&&f.inning<=9&&['上','下'].includes(f.half),'REGULATION_COMMAND_SCOPE_REQUIRED');
  if(q.type==='advanceCompressedPlateAppearance'){counts[key]=(counts[key]||0)+1;automaticPA++;P.check(counts[key]<=MAX_AUTOMATIC_PA,'HALF_INNING_PA_BOUND_EXCEEDED');}
  else{P.check(q.type==='advanceHalfInning'&&f.outs===3,'NATIVE_THIRD_OUT_REQUIRED');transitionCount++;}
 }
 const key=match.inning+':'+match.half,current=counts[key]||0,blocked=match.endingBlocker||null,limited=!match.completed&&(ordered.length===MAX_GAME_COMMANDS||match.outs<3&&current===MAX_AUTOMATIC_PA);
 const status=match.completed?'GAME_COMPLETE':blocked?'SOURCE_BLOCKED':limited?'AUTOMATIC_LIMIT_REACHED':match.outs===3?'THIRD_OUT_COMMITTED':ordered.at(-1)?.request.type==='advanceHalfInning'?'HALF_INNING_COMPLETE':'READY_FOR_AUTOMATIC_CONTINUATION';
 return J.freeze({version:VERSION,status,canContinue:!match.completed&&!blocked&&!limited,automaticPA,automaticPAInHalf:current-(key==='1:上'?1:0),plateAppearancesInHalf:current,automaticPAByHalf:counts,maxAutomaticPA:MAX_AUTOMATIC_PA,maxGameCommands:MAX_GAME_COMMANDS,maxExtraInnings:MAX_EXTRA_INNINGS,commandCount:ordered.length,transitionCount,sourceBlocker:blocked,startingInning:1,startingHalf:'上'});
}
function admit(match,receipts){const p=inspect(match,receipts);P.check(p.status!=='GAME_COMPLETE','REGULATION_GAME_ALREADY_COMPLETE');P.check(p.status!=='SOURCE_BLOCKED','REGULATION_SOURCE_BLOCKED');P.check(p.status!=='AUTOMATIC_LIMIT_REACHED','REGULATION_AUTOMATIC_LIMIT_REACHED');return p;}
module.exports=Object.freeze({VERSION,SAVE_FORMAT,MAX_AUTOMATIC_PA,MAX_GAME_COMMANDS,MAX_EXTRA_INNINGS,inspect,admit});
