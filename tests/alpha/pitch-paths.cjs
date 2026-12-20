'use strict';
// Compare identical Native IDs, from normal initialization. Run one build at a time.
// node tests/alpha/pitch-paths.cjs <project-root> <output-directory> [A,B,C]
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const assert = require('node:assert/strict'), crypto = require('node:crypto');
const root = path.resolve(process.argv[2] || '.'), out = path.resolve(process.argv[3]);
const digest = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const now = () => performance.now(), round = n => Math.round(n * 10) / 10;
let timers;
function add(name, t) { if (timers) timers[name] = round((timers[name] || 0) + now() - t); }
const ownerPath = require(path.join(root,'alpha/candidate.cjs'))+'/bip-host.cjs';
const owner = require(ownerPath), createPC = owner.createPCSession;
owner.createPCSession = async options => {
  const pc = await createPC(options);
  return {...pc, async invoke(method, input) {
    const t = now();
    try { return await pc.invoke(method, input); } finally { add(method === 'getView' ? 'ownerGetView' : method === 'getObservation' ? 'ownerObservation' : 'ownerCommand', t); }
  }, inspectPrivate() { const t = now(); try { return pc.inspectPrivate(); } finally { add('ownerInspectCopy', t); } }};
};
const nativeClone = global.structuredClone, stringify = JSON.stringify;
global.structuredClone = function(x, ...args) {
  const t = now(); try { return nativeClone(x, ...args); } finally { if (x?.alpha?.version) add('copyResponse', t); }
};
JSON.stringify = function(x, ...args) {
  const t = now(); try { return stringify(x, ...args); } finally { if (x?.data?.alpha?.version) add('httpSerialize', t); }
};
const { createExperience } = require(path.join(root,'alpha/session.cjs'));
const { createServer } = require(path.join(root,'alpha/server.cjs'));
const fast = ['fastball','middle-middle','challenge'], high = ['fastball','high-inside','challenge'];
const slider = ['slider','low-away','challenge'], expand = ['slider','low-away','expand'];
function frame(v) {
  return {seq:v.events.throughSequence, last:v.events.events.at(-1)?.eventId, record:v.report.recordDigest,
    count:v.view.count, outs:v.view.outs, runners:v.overview.runners, scores:v.view.scores, inning:v.view.inning,
    half:v.view.half, batter:v.matchup.batter.name, status:v.flow?.status || null};
}
async function run(route) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(),'bhp-path-')), sessionPath = route === 'A';
  const server = sessionPath ? null : await createServer({port:0, directory, seed:2});
  const x = server?.experience || await createExperience({directory,seed:2});
  const rows = [], commands = []; let v, step = 0, segment = 1;
  let rpc;
  if (server) {
    const token = (await (await fetch(server.origin)).text()).match(/name="session-token" content="([^"]+)"/)[1];
    rpc = async request => {
      const res = await fetch(server.origin + '/rpc',{method:'POST',headers:{'Content-Type':'application/json','X-Session-Token':token},body:JSON.stringify(request)});
      const body = await res.json(); if (!res.ok) throw Object.assign(Error(body.error),{classification:body.confirmation}); return body.data;
    };
  } else rpc = req => req.method === 'view' ? x.publicView() : x.execute(req);
  fs.mkdirSync(out,{recursive:true});
  const write = () => fs.writeFileSync(path.join(out,route+'.json'), JSON.stringify({route,transport:sessionPath?'Node Session':'loopback HTTP',node:process.version,platform:process.platform,cpu:os.cpus()[0].model,seed:2,commands,rows},null,2));
  async function command(method,input={}) {
    const id='rhythm:'+route+':'+(++step);
    if (['continueMatch','beginDetailedSegment','returnDetailedSegment','submitCatcherIntent'].includes(method)) input={requestId:id,...input};
    commands.push({id,method,input});
    const before = frame(v), request={method,input,id,sessionId:v.alpha.sessionId};
    timers={}; const t=now(); let code=null, confirmation=null;
    try { v=await rpc(request); } catch(e) {code=e.message;confirmation=e.classification||e.confirmation||null;}
    const ms=round(now()-t), parts=timers; timers=null;
    if(code){const t=now(); v=await rpc({method:'view'}); parts.failureRead=round(now()-t);}
    const after=frame(v), p=v.observation.pitches.at(-1);
    const row={method,id,segment,ms,parts,before,after,error:code,confirmation};
    if(method==='submitCatcherIntent'){
      const receipt=x.inspect().detailedReceipts['browser:'+id];
      Object.assign(row,{action:p?.batterAction,result:p?.pitchResult,actual:p?.actualPitch?.location,pa:v.observation.paOutcome?.result,receipt:receipt?digest(receipt):null});
    }
    rows.push(row);write();
    if (code) {
      if(route==='C' && code==='DETAILED_TERMINAL_SETTLEMENT_NOT_ADMITTED'){
        assert.equal(confirmation,'RULE_STOP');assert.equal(after.status,'SOURCE_BLOCKED');
        assert.deepEqual({...before,status:after.status},after);assert.equal(row.receipt,null);
        const status=await x.commandStatus(request);
        assert.equal(status.confirmation,'RULE_STOP');
        assert.equal(status.view.alpha.ruleStop,true);
        const block=x.inspect().segmentBlocked;
        const truth=block?.event?.nativePitchEvent?.battedBallPhysicalTruth;row.diagnosis={direction:truth?.direction,depth:truth?.depth,rng:block?.event?.rngBefore,draws:block?.event?.draws,actors:block?.event?.participants,source:block?.event?.sourceDigest,ownerCode:block?.ownerCode,committed:block?.committed,terminalResult:block?.production?.result?.state?.result,physicalClass:block?.event?.nativePitchEvent?.battedBallPhysicalTruth?.ballType};
        write();return row;
      }
      throw Error(code);
    }
    return row;
  }
  const pitch=([requestedPitchType,requestedTargetZone,catcherIntent])=>command('submitCatcherIntent',{viewToken:v.decision.viewToken,requestedPitchType,requestedTargetZone,catcherIntent});
  try {
    v=await rpc({method:'view'}); await command('start');
    for(const req of route==='B'?[expand,high]:[fast])await pitch(req);
    assert.equal(v.view.livePA,false);
    while(!(v.reentry.available && v.view.inning===2 && v.view.half==='上')) {
      if(v.flow?.canReturnAutomatic)await command('returnDetailedSegment',{windowToken:v.returnToken});
      else {assert.ok(v.flow?.canContinue);await command('continueMatch',{flowToken:v.flow.token});}
      assert.ok(step<50);
    }
    segment=2;await command('beginDetailedSegment',{windowToken:v.reentry.token});
    for(const req of [route==='C'?slider:fast,high,slider]) {
      const row=await pitch(req);
      if(route==='C'&&!row.error){
        const m=x.inspect().detailedMatch;
        const fly=m.detailedEvents.find(e=>e.type==='flyBallCatchResolution');
        const p=m.detailedEvents.find(e=>e.commandId==='browser:'+row.id&&e.type==='pitchCountResolved');
        row.audit={actors:p.participants,source:p.sourceDigest,before:p.rngBefore,after:p.rngAfter,draws:p.draws,physical:p.nativePitchEvent.battedBallPhysicalTruth};
        row.fly={position:fly?.playerPosition,id:fly?.fielderId,truth:fly?.physicalTruth?.direction};
        write();assert.equal(fly.physicalTruth.direction,'leftSide');assert.equal(v.view.outs,1);assert.equal(fly.playerPosition,'左外野手');
        assert.equal(v.overview.runners.some(Boolean),false);
        assert.deepEqual(row.before.scores,row.after.scores);
        assert.equal(m.gameRecord.professionalEvents.filter(e=>e.eventId===fly.eventId).length,1);
        break;
      }
      if(row.confirmation==='RULE_STOP'){console.log('PASS preserved official refusal',route,row.id);return;}
    }
    assert.equal(v.view.livePA,false);
    if(route==='A')assert.equal(v.observation.paOutcome.result,'strikeout');
    await command('save');const official=await x.officialJSON();await command('load');assert.equal(await x.officialJSON(),official);
    if(route==='C'){
      await command('returnDetailedSegment',{windowToken:v.returnToken});
      await command('continueMatch',{flowToken:v.flow.token});
    }
    console.log('PASS path',route,rows.filter(r=>r.method==='submitCatcherIntent').map(r=>r.ms));
  } finally { if(server) await server.close(); }
}
(async()=>{for(const route of (process.argv[4]||'A,B,C').split(','))await run(route);})().catch(e=>{console.error(e);process.exitCode=1;});
