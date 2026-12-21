'use strict';
const assert=require('node:assert/strict');
const C=require('../../alpha/series-career.cjs');
const N=require('../../alpha/series-native.cjs');
const {TEAMS,PITCHERS,scheduleFixture}=require('../../alpha/team-fixture.cjs');

const schedule=scheduleFixture();
assert.equal(schedule.length,4);
assert.equal(schedule.flatMap(s=>s.games).length,7);
assert.equal(Object.keys(TEAMS).length,4);

let career=C.createCareer(31);
assert.equal(career.number,1);
assert.equal(career.game.scheduleContext.homeTeamId,'tides');
assert.equal(career.game.scheduleContext.awayTeamId,'hawks');
assert.equal(career.game.playerTeamId,'tides');

assert.throws(()=>C.action(career,'substitutePitcher',{pitcherId:'tides_young'}),/SERIES_PREGAME_STARTER_LOCKED/);
assert.equal(N.pitcher(career.game).id,'pitcher');
assert.equal(N.repertoireForPitcher(N.pitcher(career.game)).includes('curveball'),false);

C.action(career,'start');
while(!career.game.completed)C.action(career,'autoPA');
C.action(career,'choose',{choice:'battery'});
C.action(career,'next');
assert.equal(career.number,2);
assert.equal(career.game.scheduleContext.homeTeamId,'hawks');
assert.equal(career.game.scheduleContext.awayTeamId,'tides');
assert.equal(N.side(career.game),'away');

C.action(career,'start');
while(!career.game.completed)C.action(career,'autoPA');
C.action(career,'choose',{choice:'film'});
for(let number=3;number<=6;number++){
  C.action(career,'next');
  assert.equal(career.number,number);
  assert.ok(career.game.scheduleContext.seriesId);
  C.action(career,'start');
  while(!career.game.completed)C.action(career,'autoPA');
  C.action(career,'choose',{choice:'film'});
}
assert.equal(career.archives.length,6);
assert.equal(career.schedule.length,4);
assert.equal(new Set(career.archives.map(a=>a.id)).size,6);
C.action(career,'next');
assert.equal(career.number,7);
assert.equal(career.game.scheduleContext.seriesId,'series-4-continuation');
C.action(career,'start');
while(!career.game.completed)C.action(career,'autoPA');
C.action(career,'choose',{choice:'film'});
assert.equal(career.archives.length,7);
assert.throws(()=>C.action(career,'next'),/SERIES_SCHEDULE_COMPLETE/);

const storms=PITCHERS.storm_pitcher;
assert.deepEqual([...storms.types],['fastball','slider']);
console.log(JSON.stringify({teams:Object.keys(TEAMS),series:schedule.map(s=>s.name),games:career.archives.length,completed:career.game.ending,stableIds:true},null,2));
