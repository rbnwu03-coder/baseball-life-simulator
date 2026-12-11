'use strict';
const {P,J}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult;
// Private per-Host, bound to the same committed object and exact command. Not a
// Save trust flag. Retrying a failed Single settlement reuses its Native facts.
function create({cacheAllProduced=false}={}){const pending=new Map();return (state,command,produce)=>{const old=pending.get(command.commandId);if(old){P.check(old.state===state&&old.digest===P.hash(command),'SINGLE_PENDING_COMMAND_CONFLICT');return J.copy(old.production);}const production=produce();if(cacheAllProduced||production.result.state.completed&&production.result.state.result==='single'&&production.result.event.battedBallPhysicalTruth?.ballType!=='groundBall')pending.set(command.commandId,{state,digest:P.hash(command),production:J.freeze(J.copy(production))});return production;};}
module.exports=Object.freeze({create});
