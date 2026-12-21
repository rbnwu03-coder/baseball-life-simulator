'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs/promises'), os=require('node:os'), path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const N=require('../../alpha/series-native.cjs');
const {lineups,opponents}=require('../../alpha/series-roster.cjs');
const C=require('../../alpha/series-career.cjs');
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const add=(o,k)=>{o[k]=(o[k]||0)+1;};
const outcomes={}, endings={},selected=new Set(),scenarios={},modes={};
const hit=['single','double','triple','homeRun'];
const gameCount=512;
const strata={};
function count(group,key,value){
  const buckets=strata[group]??={};
  add(buckets[key]??={},value);
}
function audit(m){
  const g=m.gameRecord;
  assert.equal(g.status,'final');assert.deepEqual(g.result.finalScore,m.scores);
  assert.equal(N.Scoring.validate(m).status,'valid');N.Record.assertIntegrity(g);
  assert.ok(!g.officialScoring.unresolved.some(e=>e.kind==='PA'),'unclassified PA');
  const idx={home:0,away:0};let half='',prev,ballCount={balls:0,strikes:0};
  const score={away:0,home:0};
  for(const e of m.simulationLog){
    if(e.type==='pitch'){
      const hitter=m.rosters.away.lineup.find(p=>p.id===e.batterId);
      if(e.candidateApproach)count('approach',e.candidateApproach.approach+' / '+e.beforeCount.balls+'-'+e.beforeCount.strikes,e.action);
      const reaction=e.action+' / '+e.pitchResult;
      count('execution',[e.requested.type,e.requested.zone,e.requested.intent,e.accepted.pitchClass].join('/'),e.actual.pitchClass+'/'+e.actual.location);
      for(const [group,key] of Object.entries({count:e.beforeCount.balls+'-'+e.beforeCount.strikes,
        actual:e.actual.pitchClass,stance:e.bats,mode:e.mode,intent:e.requested.intent,
        hitter:hitter.id,power:hitter.roster.power,discipline:hitter.traits.discipline,inning:e.inning})){
        count(group,key,reaction);
      }
      assert.equal(e.batterId,m.rosters.away.lineup[idx.away%9].id);      assert.ok(['pitcher','tides-young','tides-relief','tides-youth','hawks-pitcher','storm-pitcher','crows-pitcher'].includes(e.pitcherId));
      assert.deepEqual(e.beforeCount,ballCount);ballCount=e.afterCount;
      assert.ok(N.types.includes(e.actual.type));assert.ok(e.actual.region);add(modes,e.mode);
    }
    if(e.type!=='plateAppearance')continue;
    const side=e.offenseTeam;
    assert.deepEqual(e.before.scores,score);score[side]+=e.scoringRunnerIds.length;
    assert.deepEqual(e.after.scores,score);
    if(half===e.inning+e.half)assert.deepEqual(e.before,prev);
    else {assert.equal(e.before.outs,0);assert.deepEqual(e.before.runners,[null,null,null]);}
    prev=e.after;half=e.inning+e.half;
    assert.equal(e.batterId,m.rosters[side].lineup[idx[side]++%9].id);
    assert.equal(new Set(e.after.runners.filter(Boolean)).size,e.after.runners.filter(Boolean).length);
    assert.ok(e.after.outs<=3 && e.after.outs>=e.before.outs);
    if(e.inning<=6 || e.half==='下')assert.equal(e.mode,'compressed');
    count('PA',e.mode+' / '+side,e.result);
    if(e.defense)count('fielding',[e.defense.quality,e.defense.ballType,e.defense.depth,e.defense.direction,e.defense.kind].join('/'),e.result);
    if(e.mode==='detailed'){
      add(outcomes,e.defense?.kind==='doublePlay'?'doublePlay':e.result);
      const terminal=m.simulationLog.find(p=>p.eventId===e.terminalPitchId);
      assert.ok(terminal && terminal.paId===e.paId);
      if(e.result==='walk')assert.equal(terminal.afterCount.balls,4);
      if(e.result==='strikeout')assert.equal(terminal.afterCount.strikes,3);
      if(e.defense?.kind==='doublePlay'){
        assert.equal(e.result,'out');assert.equal(e.after.outs-e.before.outs,2);
        if(e.after.outs===3)assert.deepEqual(e.scoringRunnerIds,[]);
        const actors=m.simulationLog[e.sequence+1].defensiveAttribution.actors;
        assert.equal(actors.reduce((n,a)=>n+a.PO,0),2);assert.ok(actors.some(a=>a.A && a.DP));
      }
      if(e.defense?.kind==='catch')assert.equal(m.simulationLog[e.sequence+1].catchResult.caught,true);
      ballCount={balls:0,strikes:0};
    }
  }
  for(const side of ['away','home']){
    assert.equal(idx[side],Object.values(g.playerLines).filter(x=>x.teamId===g[side+'TeamId']).reduce((sum,x)=>sum+x.batting.PA,0));
    assert.equal(g.totals[side].runs,g.inningLines.reduce((sum,l)=>sum+(l[side+'Runs']||0),0));
  }
}
function sweep(){
  for(let seed=1;seed<=gameCount;seed++){
    const c=C.createCareer(seed),m=c.game,start={...m.scores};
    assert.equal(m.inning,7);assert.equal(m.half,'上');assert.equal(m.lastPitch,null);
    const nine=m.rosters.away.lineup.map(p=>p.id);assert.equal(new Set(nine).size,9);nine.forEach(id=>selected.add(id));
    assert.ok(nine.every(id=>opponents.some(p=>p.id===id)||id==='hawks-pitcher'||id==='storm-pitcher'||id==='crows-pitcher'));assert.ok(m.rosters.away.lineup.every(p=>m.simulationLog.some(e=>e.type==='plateAppearance' && e.batterId===p.id)));
    if(start.away===start.home)scenarios.tie??={seed,start};
    if(start.away+start.home<=3)scenarios.low??={seed,start};
    if(Math.abs(start.away-start.home)>=6)scenarios.large??={seed,start};
    C.action(c,'start');let i=0;
    while(!m.completed){
      if(m.half==='上' && (seed%4===0 || (seed%4!==1 && i++%3===1))) C.action(c,'pitch',seed%2?{type:'slider',zone:'low-away',intent:'expand'}:N.autoCall(m));
      else C.action(c,'autoPA');
    }
    audit(m);add(endings,m.ending);
    assert.equal(c.people.catcher.games,1);assert.equal(c.archives.length,1);
  }
  assert.ok(selected.size>=20);assert.equal(Object.keys(scenarios).length,3);assert.equal(Object.keys(endings).length,4);
  for(const r of [...hit,'out','walk','strikeout','doublePlay'])assert.ok(outcomes[r],r);
}
function compare(){
  const report={};
  for(const group of ['strong','developing','expand','challenge','lowControl','fastball','middle','fielding']){
    const tally={PA:0,hits:0,walks:0,swings:0,heldClass:0,pitches:0,outs:0};
    for(let seed=0;seed<120;seed++){
      const roster=lineups(seed),b=roster.away.lineup[0];
      // Paired controlled perturbations, same seed, batter ID, pitch command and defense.
      if(group==='developing'||group==='strong'){
        b.skills={...b.skills,batting:group==='strong'?17:3,baseballIQ:group==='strong'?15:4};
        b.traits={...b.traits,observe:group==='strong'?16:3,ballSense:group==='strong'?17:4};
      }
      if(group==='lowControl'){const p=roster.home.lineup[0];p.skills={...p.skills,control:2};}
      if(group==='fielding')for(const p of roster.home.lineup)p.skills={...p.skills,range:17,catching:17,reaction:17,throwing:17};
      const m=N.createMatch('paired-'+seed,seed,roster);
      while(m.paCount===0){
        const row=N.pitch(m,{intent:group==='expand'?'expand':'challenge',type:group==='fastball'?'fastball':'slider',
          zone:group==='middle'?'middle-middle':'low-away'},'manual');
        tally.pitches++;tally.heldClass+=Number(row.actual.pitchClass===row.accepted.pitchClass);tally.swings+=Number(row.action==='swing');
      }
      const e=m.simulationLog.find(e=>e.type==='plateAppearance');tally.PA++;tally.hits+=Number(hit.includes(e.result));tally.walks+=Number(e.result==='walk');tally.outs+=e.after.outs;
    }
    report[group]=tally;
  }
  assert.ok(report.strong.hits>report.developing.hits);
  assert.ok(report.expand.walks>report.challenge.walks);
  assert.ok(report.lowControl.heldClass/report.lowControl.pitches<report.challenge.heldClass/report.challenge.pitches);
  assert.ok(report.fielding.outs>report.challenge.outs);
  assert.notDeepEqual(report.middle,report.challenge);assert.notDeepEqual(report.fastball,report.challenge);
  return report;
}
async function storage(){
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'bhp-series-loop-'));
  let session=await C.createSeries({directory,seed:11}),v=session.view();
  async function go(method,input={}){v=await session.execute({method,input,id:randomUUID(),revision:v.revision});return v;}
  await go('start');
  const before=v;
  await assert.rejects(go('pitch',{type:'curveball',zone:'low-away',intent:'expand'}));
  assert.deepEqual(session.view(),before);
  await go('note',{text:'先看外角反應'});const call={type:'slider',zone:'low-away',intent:'expand'};
  const q={method:'pitch',input:call,id:randomUUID(),revision:v.revision};
  v=await session.execute(q);assert.ok(!('candidateApproach' in v.lastPitch));assert.deepEqual(v,await session.execute(q));
  const first=digest(v.pitches);await go('save');await go('autoPA');await go('load');assert.equal(digest(v.pitches),first);
  await go('autoPA');const after=digest(v.pitches);await go('load');await go('autoPA');assert.equal(digest(v.pitches),after);
  while(v.stage==='match')await go('autoPA');
  const official=digest(v.career.archive[0].players);await go('save');
  for(const choice of ['battery','film']){
    await go('choose',{choice});await assert.rejects(go('choose',{choice}));
    const nextRequest={method:'next',input:{},id:randomUUID(),revision:v.revision};
    v=await session.execute(nextRequest);assert.deepEqual(v,await session.execute(nextRequest));
    assert.equal(v.number,2);assert.equal(digest(v.career.archive[0].players),official);
    const d=v.career.dossier;assert.equal(d.choice,choice);
    if(choice==='film')assert.ok(d.rows.some(r=>r.observations.length));else assert.ok(d.rows.some(r=>r.onClass>0));
    await go('start');
    while(v.half==='上')await go('autoPA');
    await go('pitch',call);const expected={...v};delete expected.revision;
    const disk=JSON.parse(await fs.readFile(path.join(directory,'series-career-v4.json'),'utf8'));
    assert.equal(digest(disk.snapshot.archives[0].record),digest(C.replay(disk.seed,disk.commands).archives[0].record));
    assert.deepEqual(C.project(C.replay(disk.seed,disk.commands)),C.project(disk.snapshot));
    session=await C.createSeries({directory,seed:888});v=session.view();
    const restored={...v};delete restored.revision;assert.deepEqual(restored,expected);
    await go('load');assert.equal(v.stage,'postgame');assert.equal(v.career.people.catcher.games,1);
  }
  return {checkpointPitchDigest:first,archiveDigest:official,coldReplay:true,choices:['battery','film']};
}
(async()=>{sweep();const paired=compare(),resume=await storage();console.log(JSON.stringify({games:gameCount,selected:selected.size,scenarios,endings,outcomes,modes,paired,resume,strata},null,2));})().catch(e=>{console.error(e);process.exitCode=1;});
