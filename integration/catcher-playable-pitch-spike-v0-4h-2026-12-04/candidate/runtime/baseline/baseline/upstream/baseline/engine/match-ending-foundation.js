// Extracted from 2e9dbb6 game-ending-match.js assess and script.js half-end predicate.
// Numeric and event-fact calculations below retain their original bodies.
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./professional-rules.js'):root.ProfessionalRules);if(typeof module==='object'&&module.exports)module.exports=api;else root.MatchEndingFoundation=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Professional){
'use strict';
if(!Professional)throw Error('ProfessionalRules must load first');
function boundary(match,path,overrides={}){const captured=Professional.validateMatch(match);return Professional.assertPath(captured,path,{inning:match.inning,half:match.half,outs:match.outs,scores:match.scores,...overrides});}
function assess(match, {canResumeSimulation,getEventRef}) {
  if (!match || match.completed || match.playbackFailure || !['上','下'].includes(match.half)) return null;
  if (Professional.isProfessional(match)) boundary(match, "ending-inspection");
  const fly = match.flyRetouchState;
  if (fly && fly.source.inning === match.inning && fly.source.half === match.half && fly.phase !== 'committed') return null;
  if (match.countRunnerIntent?.status === 'pending' || match.thirdStrikeContinuationState?.status === 'pending'
    || match.thirdStrikeDefensivePitchState?.status === 'pending'
    || match.activeSituation && !canResumeSimulation(match.activeSituation)) return null;
  const regulation = match.rules?.regulationInnings || match.regulationInnings;
  if (match.inning < regulation) return null;
  const events = match.simulationLog.filter(e => e.inning === match.inning && e.half === match.half);
  const fact = [...events].reverse().find(e => e.after && ['plateAppearance','runnerOut','caughtStealing'].includes(e.type));
  if (!fact || fact.after.outs !== match.outs || JSON.stringify(fact.after.scores) !== JSON.stringify(match.scores)) return null;
  let reason;
  if (match.half === '下' && match.scores.home > match.scores.away) {
    if (!events.some(e => e.type === 'run' && e.team === 'home')) return null;
    reason = 'walkOff';
  } else if (match.outs === 3 && (match.half === '上' ? match.scores.home > match.scores.away : match.scores.away > match.scores.home)) {
    reason = match.half === '上' ? 'homeAheadAfterTop' : 'awayAheadAfterBottom';
  } else return null;
  return {version:'game-ending-v0.1', identity:match.id+'|'+match.simulationSeed+'|game-ending',
    matchId:match.id, seed:match.simulationSeed, cursor:match.simulationCursor, status:'legalEnd', reason,
    inning:match.inning, half:match.half, outs:match.outs, runners:match.runners.slice(), scores:{...match.scores},
    winner:match.scores.home > match.scores.away ? 'home' : 'away', omittedBottom:match.half === '上',
    sourceRef:getEventRef(match,fact), sourceSequence:fact.sequence,
    rules:JSON.parse(JSON.stringify(match.rules)), ruleSetId:match.ruleSetId,
    settlementCount:0};
}
function shouldEndAfterHalf(match, inning, half) {
  if (Professional.isProfessional(match)) boundary(match, "half-complete", {inning,half});
  const regulationInnings = Number(match.regulationInnings) || 7;
  if (inning < regulationInnings) return false;
  if (half === "上") return match.scores.home > match.scores.away;
  return match.scores.home !== match.scores.away;
}
function beforeHalfTransition(match){if(Professional.isProfessional(match))boundary(match,'half-transition');}
function beforeTiebreak(match){if(!Professional.isProfessional(match))return false;boundary(match,match.inning>9?'automatic-runner':'initialization');return true;}
return Object.freeze({assess,shouldEndAfterHalf,beforeHalfTransition,beforeTiebreak});
});
