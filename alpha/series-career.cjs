'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const {randomUUID, randomInt, createHash} = require('node:crypto');
const {lineups,random} = require('./series-roster.cjs');
const N = require('./series-native.cjs');
const VERSION='bhp-exhibition-career/2';
const check=(ok,code)=>{if(!ok) throw Error(code);};
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function openGame(seed,number) {
  const m=N.createMatch('bhp-'+seed+'-'+number,seed,lineups(seed));
  while(m.inning<7) N.compressed(m);
  return m;
}
function createCareer(seed) {
  check(Number.isInteger(seed) && seed>=0 && seed<=0xffffffff,'SERIES_INVALID_SEED');
  return {seed,number:1,stage:'pregame',game:openGame(seed,1),archives:[],notes:[],
    people:{catcher:{games:0},pitcher:{meetings:0},coach:{reviews:0}},actions:[]};
}
function finish(c) {
  if(!c.game.completed)return;
  c.stage='postgame';
  c.people.catcher.games++;
  c.archives.push({number:c.number,id:c.game.id,record:c.game.gameRecord,events:c.game.simulationLog,
    lineup:c.game.rosters.away.lineup.map(({id,name})=>({id,name})),ending:c.game.ending});
}
function action(c, method, input={}) {
  const m=c.game;
  if(method==='start' && c.stage==='pregame'){c.stage='match';return;}
  if(method==='note' && c.stage==='match'){
    check(typeof input.text==='string' && input.text.trim() && input.text.length<=1000,'SERIES_INVALID_NOTE');
    const b=N.batter(m);check(m.half==='上','SERIES_DEFENSE_REQUIRED');
    c.notes.push({game:m.id,batterId:b.id,text:input.text.trim(),sequence:m.simulationLog.length});return;
  }
  if(c.stage==='match'){
    if(method==='pitch') N.pitch(m,input,'manual');
    else if(method==='autoPitch') N.pitch(m,N.autoCall(m),'auto');
    else if(method==='autoPA'){
      if(m.half==='上'){
        const start=m.paCount;
        do {N.pitch(m,N.autoCall(m),'auto');} while(m.paCount===start);
      } else N.compressed(m);
    } else throw Error('SERIES_INVALID_MATCH_ACTION');
    finish(c);return;
  }
  if(method==='choose' && c.stage==='postgame') {
    check(['film','battery'].includes(input.choice),'SERIES_INVALID_CHOICE');
    const pitches=m.simulationLog.filter(e=>e.type==='pitch');
    const film=input.choice==='film';
    const source=film? pitches : pitches.filter(e=>e.pitcherId==='pitcher');
    check(source.length,'SERIES_SOURCE_REQUIRED');
    c.actions.push({game:m.id,choice:input.choice,person:film?'coach':'pitcher',sourceIds:source.map(e=>e.eventId)});
    if(film)c.people.coach.reviews++;else c.people.pitcher.meetings++;
    c.stage='between';return;
  }
  if(method==='next' && c.stage==='between'){
    c.number++;const draw=random((c.seed+Math.imul(c.number,0x9e3779b9))>>>0);
    c.game=openGame(Math.floor(draw()*4294967296),c.number);c.stage='pregame';return;
  }
  throw Error('SERIES_PHASE_CONFLICT');
}
function dossier(c,previous=c.actions.at(-1)) {
  if(!previous)return null;
  const archive=c.archives.find(a=>a.id===previous.game);
  const ids=new Set(previous.sourceIds);
  const evidence=archive.events.filter(e=>ids.has(e.eventId));
  if(previous.choice==='film')return {choice:'film',source:archive.id,number:archive.number,
    rows:archive.lineup.map(b=>({id:b.id,name:b.name,observations:evidence.filter(e=>e.batterId===b.id)
      .map(e=>({eventId:e.eventId,inning:e.inning,type:e.actual.type,location:e.actual.location,action:e.action,result:e.pitchResult}))}))};
  return {choice:'battery',source:archive.id,number:archive.number,rows:N.types.map(type=>{
    const calls=evidence.filter(e=>e.accepted.type===type);
    return {type,count:calls.length,onClass:calls.filter(e=>e.actual.pitchClass===e.accepted.pitchClass).length,
      sourceEvent:calls.at(-1)?.eventId||null};
  })};
}
function project(c){
  const m=c.game, b=N.batter(m), p=N.pitcher(m);
  const publicPlayer=({id,name,position,handedness})=>({id,name,position,...handedness});
  const credits=new Map((m.gameRecord.officialScoring?.entries||[]).filter(e=>e.kind==='PA')
    .map(e=>[e.eventId,e.classification]));
  const pa=m.simulationLog.filter(e=>e.type==='plateAppearance').map(e=>({eventId:e.eventId,batterId:e.batterId,
    inning:e.inning,half:e.half,result:e.defense?.kind==='doublePlay'?'doublePlay':credits.get(e.eventId)?.result||e.result,runs:e.runsBattedIn,mode:e.mode}));
  const attack=m.half==='下';
  const pitches=m.simulationLog.filter(e=>e.type==='pitch').map(e=>{
    const {defense,candidateApproach,...pitch}=e;
    // Public observation includes the play, never fielding skills, draws or relative timing.
    const play=defense?Object.fromEntries(['fielderId','position','ballType','direction','depth','kind'].map(k=>[k,defense[k]])):null;
    return {...pitch,defense:play};
  });
  return {gameId:m.id,number:c.number,stage:c.stage,inning:m.inning,half:m.half,outs:m.outs,runners:m.runners,
    scores:m.scores,count:{balls:m.pa?.balls||0,strikes:m.pa?.strikes||0},attack,order:m.order,
    stance:N.stance(b,p),batter:publicPlayer(b),pitcher:publicPlayer(p),types:N.types,zones:N.zones,
    lineups:Object.fromEntries(['home','away'].map(s=>[s,m.rosters[s].lineup.map(publicPlayer)])),pa,
    pitches,lastPitch:pitches.at(-1)||null,ending:m.ending||null,
    totals:m.gameRecord.totals,lines:m.gameRecord.inningLines,playerLines:m.gameRecord.playerLines,
    career:{witnessed:c.archives.flatMap(a=>a.events.filter(e=>e.type==='pitch' && e.batterId===b.id).map(e=>({
      game:a.id,number:a.number,event:e.eventId,inning:e.inning,count:e.beforeCount,type:e.actual.type,
      location:e.actual.location,action:e.action,result:e.pitchResult}))),people:c.people,choice:c.stage==='between'?c.actions.at(-1).choice:null,dossier:c.actions.at(-1)?.game===m.id?null:dossier(c),discussions:c.actions.map(a=>dossier(c,a)),notes:c.notes,
      archive:c.archives.map(a=>({number:a.number,id:a.id,ending:a.ending,choice:c.actions.find(v=>v.game===a.id)?.choice||null,result:a.record.result,totals:a.record.totals,
        lines:a.record.inningLines,players:a.record.playerLines,lineup:a.lineup}))}};
}
function replay(seed,commands) {
  const c=createCareer(seed);for(const {method,input} of commands) action(c,method,input);return c;
}
async function createSeries({directory,seed=randomInt(0,0x100000000)}) {
  const file=path.join(directory,'series-career-v2.json'),slot=path.join(directory,'series-checkpoint-v2.json');
  let career, commands=[],revision=0,busy=false,checkpoint=false;
  const epoch=randomUUID(), receipts=new Map();
  function envelope(snapshot,list){
    const body={version:VERSION,seed:snapshot.seed,commands:list,snapshot};
    return {...body,checksum:hash(body)};
  }
  async function read(target){
    const {checksum,...body}=JSON.parse(await fs.readFile(target,'utf8'));
    check(body.version===VERSION && hash(body)===checksum && Array.isArray(body.commands),'SERIES_BAD_SAVE');
    const restored=body.snapshot || replay(body.seed,body.commands);
    check(restored.seed===body.seed && restored.game.id===restored.game.gameRecord.gameId,'SERIES_SAVE_IDENTITY');
    N.Record.assertIntegrity(restored.game.gameRecord);
    if(restored.game.completed)N.Scoring.validate(restored.game);
    return {career:restored,commands:body.commands};
  }
  async function write(target,data){
    await fs.mkdir(directory,{recursive:true});
    const tmp=target+'.'+randomUUID()+'.tmp';
    try{await fs.writeFile(tmp,JSON.stringify(data),{flag:'wx'});await fs.rename(tmp,target);}
    finally{await fs.rm(tmp,{force:true}).catch(()=>{});}
  }
  try{({career,commands}=await read(file));}catch(e){if(e.code!=='ENOENT')throw e;career=createCareer(seed);await write(file,envelope(career,commands));}
  try{await fs.access(slot);checkpoint=true;}catch(e){if(e.code!=='ENOENT')throw e;}
  const view=()=>({...project(career),revision:epoch+':'+revision,checkpoint});
  async function execute(q){
    check(q && typeof q.id==='string' && q.id.length<=100 && q.id.length>=8 && q.input &&
      typeof q.input==='object' && !Array.isArray(q.input),'SERIES_INVALID_COMMAND');
    const key=hash(q);
    if(receipts.has(q.id)){check(receipts.get(q.id)===key,'SERIES_ID_CONFLICT');return view();}
    check(!busy && q.revision===epoch+':'+revision,'SERIES_STALE_VIEW');busy=true;
    try{
      if(q.method==='save'){await write(slot,envelope(career,commands));checkpoint=true;}
      else if(q.method==='load'){
        const staged=await read(slot);await write(file,envelope(staged.career,staged.commands));
        career=staged.career;commands=staged.commands;
      } else {
        // Transactions copy the active game only. Completed archives are immutable.
        const staged={...career,game:structuredClone(career.game),people:structuredClone(career.people),
          archives:[...career.archives],actions:[...career.actions],notes:[...career.notes]};
        action(staged,q.method,q.input);
        const next=[...commands,{method:q.method,input:q.input}];
        await write(file,envelope(staged,next));career=staged;commands=next;
      }
      revision++;receipts.set(q.id,key);return view();
    }finally{busy=false;}
  }
  return {view,execute};
}
module.exports={createCareer,action,replay,project,createSeries};
