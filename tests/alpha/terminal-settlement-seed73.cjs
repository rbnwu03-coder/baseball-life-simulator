'use strict';
const assert=require('node:assert/strict');
const C=require('../../alpha/series-career.cjs');
const N=require('../../alpha/series-native.cjs');

const c=C.createCareer(73);
C.action(c,'start');
C.action(c,'pitch',{type:'slider',zone:'low-away',intent:'challenge'});
while(!c.game.completed&&c.game.pa)C.action(c,'autoPA');
C.action(c,'substitutePitcher',{pitcherId:'tides_reliever'});
C.action(c,'pitch',{type:'fastball',zone:'middle-middle',intent:'challenge'});
while(!c.game.completed){
  try{C.action(c,'autoPA');}
  catch(error){
    const g=c.game.gameRecord;
    const pitching=Object.fromEntries(Object.entries(g.playerLines).filter(([,l])=>l.pitching.BF||l.pitching.R||l.pitching.ER||l.pitching.outsRecorded).map(([id,l])=>[id,l.pitching]));
    const runs=c.game.simulationLog.filter(e=>e.type==='run');
    throw Error(JSON.stringify({error:error.message,inning:c.game.inning,half:c.game.half,outs:c.game.outs,score:c.game.scores,pitching,runEvents:runs.length,runIds:runs.map(e=>e.eventId)}));
  }
}
assert.equal(c.archives.length,1);
assert.ok(['walkOff','awayAheadAfterBottom','homeAheadAfterTop','exhibitionDraw'].includes(c.game.ending));
assert.equal(c.game.gameRecord.status,'final');
const pitcherLine=c.game.gameRecord.playerLines.pitcher.pitching;
const hawksLine=c.game.gameRecord.playerLines['hawks-pitcher'].pitching;
assert.equal(pitcherLine.R,5);
assert.equal(pitcherLine.ER,5);
assert.equal(hawksLine.R,1);
assert.equal(hawksLine.ER,1);
console.log(JSON.stringify({seed:73,ending:c.game.ending,score:c.game.scores,gameEndEvents:c.game.simulationLog.filter(e=>e.type==='gameEnd').length,
  pitcherIds:c.game.pitchingParticipants?.map(p=>p.id)||[],
  pitching:{pitcher:{R:pitcherLine.R,ER:pitcherLine.ER},hawksPitcher:{R:hawksLine.R,ER:hawksLine.ER}},
  officialScoringValid:N.Scoring.validate(c.game).status==='valid',changes:c.game.pitchingChanges},null,2));
