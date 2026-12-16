(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.NativeMatchCloseout=api;})(typeof globalThis==='undefined'?this:globalThis,function(){
'use strict';
function markComplete(match){match.completed = true;}
function recordAndFinalize(match,recordHighSchoolMatchSimulationEvent,finalizeHighSchoolGameRecord){
  recordHighSchoolMatchSimulationEvent(match, {
    type: "gameEnd", inning: match.inning, half: "終", scores: match.scores,
    gameEndingIdentity:match.gameEnding.identity,reason:match.gameEnding.reason,winner:match.gameEnding.winner
  });
  finalizeHighSchoolGameRecord(match);
}
return Object.freeze({markComplete,recordAndFinalize});
});
