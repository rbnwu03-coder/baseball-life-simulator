'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const C=require('../../alpha/series-career.cjs');
const N=require('../../alpha/series-native.cjs');
const {fixtureLineups}=require('../../alpha/series-roster.cjs');
const {scheduleFixture}=require('../../alpha/team-fixture.cjs');

const games=scheduleFixture().flatMap(s=>s.games);
const allIds=new Map();
const summary=[];
for(const game of games){
  const rosters=fixtureLineups(73,game);
  for(const side of ['home','away']){
    for(const player of rosters[side].lineup){
      assert.equal(player.teamId,game[side+'TeamId']);
      assert.ok(!allIds.has(player.id)||allIds.get(player.id)===player.teamId,
        `${player.id} belongs to more than one team`);
      allIds.set(player.id,player.teamId);
    }
  }
  const tidesSide=game.homeTeamId==='tides'?'home':'away';
  const lin=rosters[tidesSide].lineup.find(p=>p.position==='C');
  const pitcher=rosters[tidesSide].lineup.find(p=>p.position==='P');
  assert.equal(lin.id,'catcher');
  assert.equal(lin.name,'林衡');
  assert.equal(lin.teamId,'tides');
  assert.equal(pitcher.teamId,'tides');
  assert.equal(pitcher.handedness.throws,pitcher.throws);
  summary.push({gameNo:game.gameNo,home:game.homeTeamId,away:game.awayTeamId,
    playerTeam:'tides',catcher:lin.id,pitcher:pitcher.id,throws:pitcher.throws});
}
assert.equal(summary.length,7);
assert.equal(summary[1].away,'tides');
assert.equal(summary[2].away,'tides');
assert.equal(summary[5].away,'tides');

const career=C.createCareer(73);
assert.equal(N.pitcher(career.game).id,'pitcher');
assert.equal(career.game.scheduleContext.homeTeamId,'tides');
assert.equal(career.game.scheduleContext.awayTeamId,'hawks');
assert.equal(career.game.rosters.home.lineup.find(p=>p.position==='C').id,'catcher');

const report={summary,playerTeamIds:[...allIds.entries()].map(([id,teamId])=>({id,teamId}))};
const dir=path.join(__dirname,'../../docs/game-design/behind-home-plate/team-career-integration-v1-1/evidence');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'roster-identity.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
