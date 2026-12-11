'use strict';
// Pure, rebuildable projection of an already committed Owner inspection.
// No Native, RNG, scoring, mutation, persistence or parallel match state.
const version='match-commentary-view/0.5-B';
function project(state){
 if(!state?.detailedMatch)return {version,available:false,scope:'尚未取得正式比賽。',rows:[],halves:[]};
 const m=state.continuedMatch||state.detailedMatch,events=(state.continuedMatch?m.simulationLog:m.detailedEvents)||[],ledger=state.continuedMatch?'Match.simulationLog':'Match.detailedEvents',base=m.professionalSource.baseSource||m.professionalSource;
 const actors=new Map(base.actorBindings.map(a=>[a.actorId,a])),people=new Map(state.world.persons.map(p=>[p.personId,p.name])),refs=new Set((m.gameRecord.professionalEvents||[]).map(e=>e.eventId));
 const seen=new Set(),rows=[],halves=new Map();let prior=-1;
 const frame=f=>f&&Number.isInteger(f.outs)&&Array.isArray(f.runners)&&f.runners.length===3&&Number.isFinite(f.scores?.home)&&Number.isFinite(f.scores?.away)?{outs:f.outs,runners:f.runners.map(Boolean),scores:{home:f.scores.home,away:f.scores.away}}:null;
 const person=actorId=>{const binding=actors.get(actorId);return {actorId:actorId||null,personId:binding?.personId||null,name:binding?people.get(binding.personId)||null:null};};
 for(const e of events){
  if(typeof e.eventId!=='string'||!Number.isSafeInteger(e.sequence)||e.sequence<=prior||seen.has(e.eventId))throw Error('COMMENTARY_STABLE_ID_OR_ORDER_MISSING');seen.add(e.eventId);prior=e.sequence;
  if(!['plateAppearance','pitchCountResolved','halfInningEnd','sideChange','walkOff','gameEnd'].includes(e.type))continue;
  if(!refs.has(e.eventId))throw Error('COMMENTARY_EVENT_NOT_IN_COMMITTED_RECORD');
  const context=e.type==='gameEnd'?e.professional?.commandBefore:e;
  if(!Number.isInteger(context?.inning)||!['上','下'].includes(context?.half))throw Error('COMMENTARY_HALF_CONTEXT_MISSING');
  const halfKey=context.inning+':'+context.half;let half=halves.get(halfKey);if(!half){half={key:halfKey,inning:context.inning,half:context.half,closed:false,closureEventId:null};halves.set(halfKey,half);}
  const row={eventId:e.eventId,sequence:e.sequence,type:e.type,inning:context.inning,half:context.half,halfKey,source:{ledger,record:'GameRecord.professionalEvents',eventId:e.eventId,sequence:e.sequence,sourceDigest:e.professional?.sourceDigest||e.sourceDigest||base.digest}};
  if(e.type==='plateAppearance'){
   const compressed=e.professional?.commandType==='advanceCompressedPlateAppearance';
   row.kind=compressed?'compressed-pa':'detailed-pa';row.batter=person(e.batterId);row.result=typeof e.result==='string'?e.result:null;row.before=frame(e.before);row.after=frame(e.after);
   row.scoreDelta=row.before&&row.after?{home:row.after.scores.home-row.before.scores.home,away:row.after.scores.away-row.before.scores.away}:null;
   row.scope=compressed?'僅正式打席結果；未提供逐球或守備過程。':'正式詳細打席結果。';
  }else if(e.type==='pitchCountResolved'){
   row.kind='detailed-pitch';row.batter=person(e.participants?.batter?.actorId);row.pitchResult=e.nativePitchEvent?.pitchResult||null;row.pitchNumber=e.nativePitchEvent?.pitchNumber||null;row.countBefore=e.countBefore||null;row.countAfter=e.countAfter||null;
  }else {row.kind='boundary';row.scores=e.scores?{home:e.scores.home,away:e.scores.away}:null;
   if(e.type==='halfInningEnd'){half.closed=true;half.closureEventId=e.eventId;half.closure='halfInningEnd';}
   if(e.type==='gameEnd'){half.closed=true;half.closureEventId=e.eventId;half.closure='gameEnd';}
  }
  rows.push(row);
 }
 return {version,available:true,matchId:m.id,sourceDigest:base.digest,throughSequence:prior,rows,halves:[...halves.values()],currentHalf:['上','下'].includes(m.half)?m.inning+':'+m.half:rows.at(-1)?.halfKey||null,completed:!!m.completed,scope:'依目前 Save 中已提交的正式 Ledger 重建；未提供的逐球、守備細節與未提交候選不在此紀錄。',coverage:{ledger,firstSequence:events[0]?.sequence??null,lastSequence:prior,ledgerEvents:events.length,displayedEvents:rows.length,omitted:'開場／守備內部事件與 run 明細不另做重複播報；得分使用 PA 正式 before/after。'}};
}
module.exports={project,version};
