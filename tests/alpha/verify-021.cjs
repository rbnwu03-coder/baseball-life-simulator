'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.argv[2]);
const read=name=>JSON.parse(fs.readFileSync(path.join(root,name+'.json')));
for(const [name,baseline,n] of [['after7','before7',3],['afterSkip','before7',3],['afterFast','beforeFast',2]]){
 const run=read(name),old=read(baseline);
 assert.equal(run.pass,true);assert.deepEqual(run.errors,[]);assert.equal(run.seed,old.seed);
 const live=run.rows.filter(t=>t.record);
 assert.equal(live.length,n);
 for(const [i,t] of live.entries()){
  assert.deepEqual(t.pitch,old.rows[i].pitch);
  assert.equal(t.record,old.rows[i].record);
  assert.ok(t.retained.includes('第 '+t.pitch.pitchNumber+' 球'));
  assert.ok(t.retained.includes(t.pitch.actualPitch.velocity+' mph'));
  if(name!=='after7')continue;
  assert.equal(t.speed,'1');assert.equal(t.reduced,false);
  assert.ok(t.presentation>=3000&&t.presentation<=4000);
  assert.ok(t.hold>=1100&&t.hold<=1250);
  let revealed=false;
  for(const beat of t.beats){
   if(beat.name==='call')revealed=true;
   const c=revealed?t.pitch.countAfter:t.pitch.countBefore;
   assert.deepEqual(beat.count,[String(c.balls),String(c.strikes)]);
  }
  assert.equal(revealed,true);
  assert.equal(t.beats.at(-1).name,'decision');
 }
 if(name==='afterSkip')assert.ok(live[0].presentation<1000&&live[1].hold>=1100);
 if(name==='after7'){
   const [normal,triple,fast,skip,again,reduced]=run.rows.slice(n);
   assert.ok(normal.presentation>triple.presentation&&triple.presentation>fast.presentation);
   assert.ok(skip.hold<50&&again.hold>=1100&&reduced.reduced&&reduced.hold>=1100);
   for(const r of run.rows.slice(n))assert.equal(r.retained,live.at(-1).retained);
   assert.ok(run.video[0]>live[0].control/1000&&run.video[2]>10);
   assert.ok(fs.statSync(path.join(root,'live.webm')).size>50000);
 }
 console.log('PASS',name,n);
}