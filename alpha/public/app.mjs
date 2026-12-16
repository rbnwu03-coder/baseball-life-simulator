import {PresentationDirector} from './director.mjs';
import {createScene,screenColumns,zoneRows,zoneNames,typeNames,resultNames,locationZone,actualLocation} from './scene.mjs';
const $ = id => document.getElementById(id);
const node = (tag,text,cls) => { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(cls)n.className=cls; return n; };
const token=document.querySelector('meta[name=session-token]').content;
const scene=createScene(), media=matchMedia('(prefers-reduced-motion: reduce)');
let state=null,working=false,pending=null,decision=false,phase='observation',playing=false,timer=null,playRun=0,operation=0,lastGroup=[],lastSummary=null,returnFocus=null,selectedType='fastball',selectedZone='middle-middle',seenOffers=new Set(),postShown=false;
const rehearsalKey='bhp-alpha-prototype-rehearsal/0.1';
let rehearsal={version:'PROTOTYPE_ONLY',responses:[],negotiations:[],settled:false};
try{const old=JSON.parse(localStorage.getItem(rehearsalKey));if(old?.version==='PROTOTYPE_ONLY'&&Array.isArray(old.responses)&&Array.isArray(old.negotiations))rehearsal=old;}catch{}
$('reduced').checked=media.matches;
const text=(id,value)=>$(id).textContent=value;
const shown=()=>document.querySelector('dialog[open]');
const result=value=>resultNames[value]||value||'尚無紀錄';
const side=value=>({R:'右打',L:'左打',S:'左右開弓（站位未知）'})[value]||'打擊側未知';
const ownNote=(person=state?.matchup.batter.personId)=>state?.journal.notes.filter(n=>n.personId===person).at(-1);
const blocked=()=>state?.flow?.status==='SOURCE_BLOCKED';
const canPitch=()=>state?.alpha.started&&state.view.livePA&&decision&&!working&&!pending&&!shown()&&!blocked()&&phase==='decision';
function pause(message){playing=false;playRun++;clearTimeout(timer);timer=null;if(message)text('status',message);renderLocks();}
function openDialog(id){pause();const active=document.activeElement;if(active&&active!==document.body)returnFocus=active;const current=shown();delete $(id).dataset.returnDialog;if(current&&current.id!==id){$(id).dataset.returnDialog=current.id;current.close();}$(id).showModal();renderLocks();}
function closeDialog(dialog){const parent=dialog.dataset.returnDialog;delete dialog.dataset.returnDialog;dialog.close();if(parent&&(parent!=='pregame'||state?.alpha.mode==='PREGAME'))$(parent).showModal();if(returnFocus?.isConnected&&!returnFocus.disabled)returnFocus.focus();renderLocks();}
for(const dialog of document.querySelectorAll('dialog')){
  dialog.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeDialog(dialog)));
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(dialog.id==='pregame')return;pause();closeDialog(dialog);});
  dialog.addEventListener('close',renderLocks);
}
function setPhase(value){phase=value;document.body.dataset.phase=value;text('phase-label',value.toUpperCase());}
class AlphaDirector extends PresentationDirector{
  async wait(ms,run){return super.wait(ms/Number($('speed').value),run);}
  async summary(summary,reveal=()=>{},replay=false){
    this.cancel();const run=this.run;this.active=true;this.skipping=false;
    const rows=structuredClone(summary.rows),entry=rows.findLast(r=>r.type==='gameEnd')||rows.findLast(r=>r.result)||rows.at(-1);
    this.history.push({eventIds:rows.map(r=>r.eventId),replay});
    setPhase('execution');$('manga').hidden=false;text('manga-kicker',`L${summary.level} · ${replay?'關鍵事件回顧':'正式賽況'}`);
    text('manga-title',entry?.type==='gameEnd'?'比賽結束。':result(entry?.result));
    const score=rows.filter(r=>r.scoreDelta).reduce((n,r)=>n+r.scoreDelta.home+r.scoreDelta.away,0);
    text('manga-copy',`${entry?.batter?.name?entry.batter.name+' 完成打席。':''}${score>0?`這個打席帶回 ${score} 分。`:''}依已成立的比賽紀錄呈現。`);renderLocks();
    await this.wait(summary.level>=3?750:450,run);if(run!==this.run)return;
    reveal();await this.wait(100,run);if(run!==this.run)return;
    this.active=false;this.onEnd();
  }
}
const director=new AlphaDirector({reduced:()=>$('reduced').checked,onPhase:(value)=>{
  if(value==='execute'||value==='hold'){setPhase('execution');$('manga').hidden=false;text('manga-kicker','已收到正式投球 · 漫畫演出');text('manga-title',value==='execute'?'投手出手。':'打者回應。');text('manga-copy','演出僅呈現已成立事件，不推算球路或揮棒時機。');}
  renderLocks();
},onReveal:(pitch,pa)=>{
  if(stagedResult){state=stagedResult;stagedResult=null;render();}
  text('manga-title',pa?result(pa.paResult||pa.result||state.overview.paResult):result(pitch.pitchResult));
  text('manga-copy',pitch.actualPitch?`${typeNames[pitch.actualPitch.pitchType]||pitch.actualPitch.pitchType} · ${actualLocation(pitch.actualPitch.location)}。目標與實投可以不同。`:'正式結果已成立。');
},onEnd:()=>{$('manga').hidden=true;}});
let stagedResult=null;
async function transport(request){
  const response=await fetch('/rpc',{method:'POST',headers:{'Content-Type':'application/json','X-Session-Token':token},body:JSON.stringify(request)});
  const body=await response.json();if(!response.ok){const e=Error(body.error||'REQUEST_REJECTED');e.confirmed=true;throw e;}return body.data;
}
async function invoke(method,input={},options={}){
  if(working)return null;
  working=true;if(!options.automatic)pause();else clearTimeout(timer);const ticket=++operation;
  pending=options.retry?pending:{method,input,id:'alpha:'+crypto.randomUUID(),sessionId:state.alpha.sessionId};
  const request=pending;setPhase('execution');renderLocks();text('status',method==='load'?'正在驗證並讀回正式存檔，請稍候…':method==='newMatch'?'正在建立下一場合法測試對戰…':'正在處理，請稍候…');
  try{
    const beforeSequence=state.events.throughSequence, priorId=state.alpha.sessionId;
    const data=await transport(request);if(ticket!==operation)return null;
    pending=null;
    if(method==='load'||method==='newMatch'){
      director.cancel();lastGroup=[];lastSummary=null;seenOffers.clear();decision=false;postShown=false;stagedResult=null;
      selectedType='fastball';selectedZone='middle-middle';
    }
    const group=method==='submitCatcherIntent'?data.events.events.filter(e=>e.sequence>beforeSequence):[];
    if(group.some(e=>e.type==='pitchCountResolved')){
      lastGroup=structuredClone(group);lastSummary=null;stagedResult=data;
      await director.play(group,{groundoutReady:true});if(ticket!==operation)return null;
      if(stagedResult){state=stagedResult;stagedResult=null;}
    }else if(method==='continueMatch'){
      const rows=data.commentary.rows.filter(r=>r.sequence>state.commentary.throughSequence),scoring=rows.some(r=>r.scoreDelta&&(r.scoreDelta.home||r.scoreDelta.away)),final=rows.some(r=>r.type==='gameEnd');
      const level=final?3:Math.max(state.importance.level,data.importance.level,scoring?2:0);
      if(rows.length&&level>=2){lastGroup=[];lastSummary={rows,level};await director.summary(lastSummary,()=>{state=data;render();});if(ticket!==operation)return null;}
      state=data;
    }else state=data;
    if(method==='start'){decision=false;closeIf('pregame');}
    if(method==='beginDetailedSegment'){decision=true;}
    if(!state.view.livePA)decision=false;
    if(priorId!==state.alpha.sessionId||method==='load')pause();
    setPhase(state.view.livePA&&decision?'decision':'observation');
    text('status',method==='save'?'已保存正式比賽與私人筆記。':method==='load'?'已載入。播放保持暫停，請重新觀察目前局面。':method==='note'?'私人假說已保存；原假說仍可回看。':method==='linkEvidence'?'已記下你的證據判讀。':'');
    render();return state;
  }catch(error){
    if(error.confirmed){pending=null;try{state=await transport({method:'view'});}catch{} }
    setPhase(state?.view.livePA&&decision?'decision':'observation');
    const known=/TERMINAL|SOURCE|ADMISSION|UNSUPPORTED|NOT_ADMITTED|SINGLE_/.test(error.message);
    text('status',known?'此局面尚無已核准的正式結算支援，已停止操作。可保存局面；不會替換投球結果。':error.confirmed?'操作未完成：'+error.message:'連線中斷，操作狀態尚未確認。請重試同一操作；不會另送新球。');
    pause();render();return null;
  }finally{
    if(ticket===operation){working=false;render();if(state?.report.completed&&!postShown){postShown=true;renderPostgame();openDialog('postgame');}else if(state?.alpha.mode==='PREGAME'&&!shown())openDialog('pregame');}
  }
}
function closeIf(id){if($(id).open)$(id).close();}
function renderLocks(){
  if(!state)return;
  const locked=working||!!pending;
  text('load',working&&pending?.method==='load'?'載入中…':'載入');
  text('pregame-load',working&&pending?.method==='load'?'載入中，請稍候…':'載入上次 Alpha');
  text('takeover',working&&pending?.method==='beginDetailedSegment'?'接管中，請稍候…':'接管這個打席');
  text('restart-match',working&&pending?.method==='newMatch'?'建立中…':'重開測試');
  $('pregame').setAttribute('aria-busy',String(working));
  document.body.dataset.ready=String(!locked&&!director.active);
  $('pitch').disabled=!canPitch();
  for(const b of document.querySelectorAll('#pitch-types button,#zone-grid button'))b.disabled=!canPitch();
  $('intent').disabled=!canPitch();
  for(const id of ['save','load','scope','restart-match','wrist-open','dugout-open','edit-hypothesis','wrist-edit','note-save','enter-decision','takeover','decline','watch-step','return-auto','report-open','next-match','report-save','start-match','pregame-load','rehearsal-open','dugout-rehearsal'])$(id).disabled=locked;
  $('start-match').disabled=locked||state.alpha.started;
  $('save').disabled=locked||!state.alpha.started;
  $('load').disabled=locked||!state.alpha.saveAvailable;
  $('pregame-load').disabled=$('load').disabled;
  $('watch-play').disabled=locked||!state.flow?.canContinue||playing||shown();
  $('watch-step').disabled=locked||!state.flow?.canContinue||shown();
  $('watch-pause').disabled=!playing;
  $('takeover').disabled=locked||!state.reentry.available;
  $('return-auto').disabled=locked||!state.flow?.canReturnAutomatic;
  $('skip').disabled=!director.active;
  $('review-event').disabled=locked||!lastGroup.length&&!lastSummary;
  $('retry').hidden=!pending;$('retry').disabled=working;
  text('watch-status',working?'處理中':playing?'自動觀戰中':'已暫停');
  for(const b of document.querySelectorAll('[data-link-event]'))b.disabled=locked||!b.dataset.noteId;
}
function render(){
  if(!state)return;
  const v=state.view,f=state.flow,m=state.matchup,started=state.alpha.started;
  text('away-name',state.overview.clubs.away);text('home-name',state.overview.clubs.home);text('score',`${v.scores.away} : ${v.scores.home}`);
  text('inning',state.report.completed?'正式終場':started?`${v.inning} 局${v.half}`:'賽前準備');
  text('team-state',f?.playerTeamAtBat?'自家球隊進攻':started?'主隊守備':'準備迎接第一位打者');
  text('balls',v.count.balls??'—');text('strikes',v.count.strikes??'—');text('outs',v.outs);
  text('runners',state.overview.runners.some(Boolean)?state.overview.runners.map((r,i)=>r?`${i+1}壘有人`:null).filter(Boolean).join(' · '):'空壘');
  text('mode',!started?'賽前準備':state.report.completed?'比賽結束':blocked()?'規則邊界 · 已停止':v.livePA?'捕手手動配球':f?.canReturnAutomatic?'打席已結束':'自動模式 · 觀戰');
  text('resource',`詳細段落 ${state.alpha.detailedSegmentsUsed} / 2 · Alpha 範圍`);
  text('pitcher-name',m.pitcher.name||'未知');text('pitcher-hand',m.pitcher.throws==='R'?'右投':m.pitcher.throws==='L'?'左投':'慣用手未知');
  text('batter-name',m.batter.name||'未知');text('batter-side',side(m.batter.bats));text('catcher-name',state.overview.actors.catcher.name);
  text('catcher-role',f?.playerTeamAtBat?'對方捕手':'你 · 捕手');
  scene.setStance(m.batter.bats);
  document.querySelector('.target-plane').classList.toggle('spectating',!v.livePA);
  const columns=screenColumns(m.batter.bats),contract=state.targetOptions;
  text('grid-caption',columns?columns.map(c=>({inside:'內角',middle:'中央',away:'外角'})[c]).join('　　'):'站位未知 · 不推算內外角');
  const zones=columns?zoneRows.flatMap(r=>columns.map(c=>r+'-'+c)):[];
  const enabled=new Set(contract.availableZones.filter(z=>z.enabled).map(z=>z.id));
  if(v.livePA&&!enabled.has(selectedZone))selectedZone=enabled.has('middle-middle')?'middle-middle':enabled.values().next().value||null;
  $('zone-grid').replaceChildren(...zones.map(id=>{const b=node('button',zoneNames[id]);b.type='button';b.dataset.zone=id;b.classList.toggle('selected',selectedZone===id);b.setAttribute('aria-pressed',String(selectedZone===id));b.disabled=!enabled.has(id)||!canPitch();b.addEventListener('click',()=>{selectedZone=id;render();});b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const i=zones.indexOf(id),delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[e.key],next=zones[Math.max(0,Math.min(8,i+delta))];if(enabled.has(next)){selectedZone=next;render();document.querySelector(`[data-zone="${next}"]`)?.focus();}});return b;}));
  text('zone-caption',v.livePA?'九方向分類 · 不保證落點':m.batter.bats==='L'?'左打站位示意 · 尚無合法目標指令':'觀戰中 · 目標操作關閉');
  const types=state.repertoire.availablePitchTypes;
  if(!types.includes(selectedType))selectedType=types[0]||null;
  $('pitch-types').replaceChildren(...types.map(t=>{const b=node('button',typeNames[t]||t);b.dataset.pitchType=t;b.setAttribute('aria-pressed',String(t===selectedType));b.classList.toggle('selected',t===selectedType);b.addEventListener('click',()=>{selectedType=t;render();});return b;}));
  text('selected-target',zoneNames[selectedZone]||'尚無合法位置');text('hypothesis-summary',ownNote()?.text||'情報不足，先觀察。');
  $('callingbar').hidden=!started||!v.livePA||!decision||state.report.completed;
  const activeWindow=started&&!state.report.completed&&!blocked()&&v.livePA&&!decision;
  const offer=started&&!v.livePA&&state.reentry.available&&!seenOffers.has(state.reentry.token)&&!working;
  $('window-card').hidden=!(activeWindow||offer);
  $('enter-decision').hidden=!activeWindow;$('takeover').hidden=!offer;$('decline').hidden=!offer;
  text('window-title',offer?'有一個合法接管窗口。':'輪到你配球了。');
  text('window-copy',offer?`${v.inning}局${v.half}，${v.outs}出局。這位打者尚未開始下一球；你可以接管或繼續觀戰。`:'先看局勢與護腕，再進入配球。開關面板不會投球。');
  text('importance',state.importance.reasons.join(' · ')||'例行對戰');
  $('spectator-caption').hidden=!started||v.livePA||offer||working;
  text('spectator-kicker',state.report.completed?'OFFICIAL / 正式終場':f?.playerTeamAtBat?'隊友進攻':'觀戰 / 主隊守備');
  text('spectator-title',state.report.completed?`${v.scores.away} : ${v.scores.home}`:f?.canReturnAutomatic?'打席已正式結束。':f?.lastAutomaticPA?result(f.lastAutomaticPA.result):'返回觀戰，看看局勢如何改變。');
  const lastPA=f?.lastAutomaticPA?state.commentary.rows.find(r=>r.eventId===f.lastAutomaticPA.eventId):null;
  const runs=lastPA?.scoreDelta?(lastPA.scoreDelta.home+lastPA.scoreDelta.away):0;
  text('spectator-copy',blocked()?'目前無合法後續結算；保留局面，不替換結果。':f?.lastAutomaticPA?`最近打席：${f.lastBatterName||'上一位打者'}。${runs>0?`這個打席帶回 ${runs} 分。`:''}目前 ${v.inning} 局${v.half}，${v.outs} 出局。`:'正式結果已記錄。你可以暫停、逐步推進或自動觀戰。');
  $('return-auto').hidden=!f?.canReturnAutomatic;$('report-open').hidden=!state.report.completed;
  $('watch-play').hidden=state.report.completed||v.livePA||f?.canReturnAutomatic;
  $('watch-step').hidden=$('watch-play').hidden;
  text('watch-detail',f?.playerTeamAtBat?'自家球隊進攻，自動打席由正式核心結算':v.livePA?'下一球等待你的正式配球指令':'在合法接管窗口停下，速度只影響呈現');
  text('calling-limit','要求 ≠ 接納 ≠ 實投；正式結果由比賽核心決定。');
  const p=state.observation.pitches.at(-1),latest=state.commentary.rows.findLast(r=>r.result);
  text('last-result',state.report.completed?`正式終場 · ${v.scores.away} : ${v.scores.home}`:p&&v.livePA?`上一球：${typeNames[p.actualPitch.pitchType]} · ${actualLocation(p.actualPitch.location)} · ${result(p.pitchResult)}`:latest?.result?`${latest.inning}局${latest.half} · ${latest.batter?.name||'打者'} · ${result(latest.result)}`:started?'先觀察局面，再為第一球做決定。':'賽前準備');
  $('review-event').hidden=!lastGroup.length&&!lastSummary;
  const mark=$('actual-marker'),z=p?locationZone(p.actualPitch.location):null,index=zones.indexOf(z);
  mark.hidden=index<0||!v.livePA;
  if(index>=0){mark.style.left=(10+(index%3)*31)+'%';mark.style.top=(45+Math.floor(index/3)*44)+'px';}
  renderPregame();renderWristband();renderPostgame();renderLocks();
}
function renderPregame(){
  const p=state.pregame,m=state.matchup;
  const starter=p.lineups.home.find(p=>p.position==='P');
  $('pregame-match').replaceChildren(node('strong',p.clubs.away),node('span','VS'),node('strong',p.clubs.home));
  $('pregame-battery').replaceChildren(node('p',`先發投手 ${starter?.name||'未知'} · ${starter?.throws==='L'?'左投':starter?.throws==='R'?'右投':'慣用手未知'}`),node('p',`你是捕手 ${p.catcher.name}`),node('p',`已核准球種：${state.repertoire.availablePitchTypes.map(t=>typeNames[t]).join('、')}`));
  $('pregame-lineup').replaceChildren(...p.lineups.away.map(x=>node('li',`${x.name} · ${x.position} · ${side(x.bats)}`)));
}
function renderWristband(){
  const m=state.matchup,o=state.observation;
  text('history-person',`${m.batter.name} · ${side(m.batter.bats)}`);
  text('batter-statistics',m.statistics?`${m.statistics.PA} PA · ${m.statistics.AB} AB · ${m.statistics.H} H · ${m.statistics.BB} BB · ${m.statistics.SO} SO`:'正式統計尚未取得');
  $('batter-history').replaceChildren(...(m.history.length?m.history.map(h=>node('div',`${h.inning}局${h.half} · ${result(h.result)}${h.kind==='compressed'?' · 僅有結果':''}`,'history-row')):[node('p','本場尚無先前正式打席。','muted')]));
  text('pitch-history-context',`最近詳細打席：${o.participants.batter.name} · 本打席 ${o.pitches.length} 球`);
  const heat=zoneRows.flatMap(r=>['inside','middle','away'].map(c=>r+'-'+c));
  $('heatmap').replaceChildren(...heat.map(z=>{const d=node('div',zoneNames[z]);d.dataset.heatZone=z;d.append(node('strong',o.pitches.filter(p=>locationZone(p.actualPitch.location)===z).length));return d;}));
  $('pitch-history').replaceChildren(...(o.pitches.length?o.pitches.map(p=>{
    const d=node('div',undefined,'pitch-row');d.dataset.eventId=p.eventId;
    d.append(node('strong',`第 ${p.pitchNumber} 球 · ${result(p.pitchResult)} · ${p.batterAction==='swing'?'揮棒':'未揮棒'}`));
    const c=node('div',undefined,'causality');
    c.append(node('span',`要求：${typeNames[p.typeCalling?.requestedPitchType]||'自動球種'}／${zoneNames[p.targetCalling?.requested.targetZone]||'自動目標'}`));
    const accepted=p.targetCalling?.accepted.targetIntent;
    c.append(node('span',`接納：${typeNames[p.typeCalling?.acceptedPitchType]||'自動接納'}／${accepted?JSON.stringify(accepted):'自動目標'}`));
    c.append(node('span',`實投：${typeNames[p.actualPitch.pitchType]} · ${actualLocation(p.actualPitch.location)} · ${p.actualPitch.velocity} mph`));
    d.append(c);
    const details=node('details'),summary=node('summary','來源與時間');
    details.append(summary,node('p',`來源 ${p.source.record}／${p.source.eventId}；發生與公開取得：正式事件 #${p.eventSequence}；可見：防守捕手；分類：正式紀錄；歷史事件不過時，推論仍可能改變。`));d.append(details);return d;
  }):[node('p','尚無已提交投球。','muted')]));
  const notes=state.journal.notes.filter(n=>n.personId===m.batter.personId);
  $('notes').replaceChildren(...(notes.length?notes.map(n=>{const d=node('div',n.text,'note-row');d.append(node('small',`私人假說 · ${n.acquiredAt} · 截至事件 #${n.asOfSequence}`));return d;}):[node('p','尚未建立假說。沒有球探來源時，不自動替你猜。','muted')]));
  const note=ownNote(o.participants.batter.personId);
  $('evidence-links').replaceChildren(...o.pitches.map(p=>{
    const d=node('div'),label=node('p',`第 ${p.pitchNumber} 球：對你的假說…`);d.append(label);
    const controls=node('div',undefined,'link-controls');
    for(const [relation,label]of [['supports','支持'],['contradicts','抵觸'],['uncertain','尚無法確認']]){
      const b=node('button',label);b.dataset.linkEvent=p.eventId;b.dataset.noteId=note?.id||'';b.disabled=!note||working;b.addEventListener('click',()=>{if(note)void invoke('linkEvidence',{noteId:note.id,eventId:p.eventId,relation});});controls.append(b);
    }
    const links=state.journal.links.filter(l=>l.eventId===p.eventId&&l.noteId===note?.id);
    d.append(controls,node('small',links.length?'你的標記：'+links.map(l=>({supports:'支持',contradicts:'抵觸',uncertain:'未定'})[l.relation]).join('、'):note?'尚未標註':'先為這位打者留下假說。'));return d;
  }));
}
function renderPostgame(){
  const r=state.report;
  text('final-score',`${state.overview.clubs.away} ${r.scores.away} : ${r.scores.home} ${state.overview.clubs.home}`);
  const table=node('table'),head=node('tr');head.append(node('th','球隊'));
  const lines=Array.isArray(r.innings)?r.innings:[];
  const innings=[...new Set(lines.map(l=>l.inning))];
  for(const i of innings)head.append(node('th',i));head.append(node('th','R'));table.append(head);
  for(const s of ['away','home']){const tr=node('tr');tr.dataset.reportSide=s;tr.append(node('td',state.overview.clubs[s]));for(const i of innings){const line=lines.find(l=>l.inning===i);const value=s==='home'&&line?.homeNotPlayed?'X':line?.[s+'Runs']??'—';tr.append(node('td',value));}tr.append(node('td',r.scores[s]));table.append(tr);}
  $('line-score').replaceChildren(table);
  $('team-totals').replaceChildren(...['away','home'].map(s=>{const t=r.totals?.[s];return node('p',`${state.overview.clubs[s]}：${t?`得分 ${t.runs} · 安打 ${t.hits} · 失誤 ${t.errors}`:'尚未取得正式統計'}`);}));
  const pitcherId=state.pregame.lineups.home.find(p=>p.position==='P')?.personId,pitching=r.players[pitcherId]?.pitching;
  if(pitching)$('team-totals').append(node('p',`先發投手：BF ${pitching.BF} · SO ${pitching.SO} · BB ${pitching.BB} · 正式出局數 ${pitching.outsRecorded}`));
  $('calling-report').replaceChildren(...state.archives.map((a,i)=>node('p',`詳細打席 ${i+1} · ${a.inning}局${a.half} · ${a.pitches.length} 球 · ${result(a.result)}`)),node('p',`私人假說 ${state.journal.notes.length} 則；證據標記 ${state.journal.links.length} 筆。球探推論尚未取得。`));
  const significant=state.commentary.rows.filter(x=>x.kind==='detailed-pa'||x.type==='gameEnd'||x.scoreDelta&&(x.scoreDelta.home||x.scoreDelta.away));
  $('key-events').replaceChildren(...significant.map(x=>node('p',`${x.inning}局${x.half} · ${x.type==='gameEnd'?'正式終場':`${x.batter?.name||''} ${result(x.result)}`}`)));
}
function editNote(){text('note-person',`${state.matchup.batter.name} · 私人觀察`);$('note-text').value=ownNote()?.text||'';openDialog('hypothesis');$('note-text').focus();}
function persistRehearsal(){try{localStorage.setItem(rehearsalKey,JSON.stringify(rehearsal));}catch{}renderRehearsal();}
function renderRehearsal(){
  const voices=[['command','正式戰術命令（排練）','總教練','滿壘時不要輕易保送。',['遵從','違令']],['advice','教練私人建議（排練）','投手教練','可以觀察外角球的回應，不要只相信一次結果。',['參考','忽略']],['observation','隊友觀察（排練）','一壘手','我剛才看到打者站位前移；只是我的觀察。',['參考','忽略']],['rumor','未驗證傳聞（排練）','未具名轉述者','聽說他與教練意見不同，尚無證據。',['記入排練筆記','忽略']]];
  $('voice-cards').replaceChildren(...voices.map(([id,title,speaker,content,actions])=>{const c=node('section',undefined,'voice-card '+id);c.append(node('h3',title),node('p',content),node('small',`來源：受控劇本／${speaker} · 取得時間：排練開始 · 不代表本場人物事實`));const group=node('div');for(const action of actions){const b=node('button',action);b.addEventListener('click',()=>{if(rehearsal.responses.some(r=>r.voiceId===id))return;rehearsal.responses.push({voiceId:id,category:title,response:action,source:'PROTOTYPE_SCRIPT',acquiredAt:new Date().toISOString()});persistRehearsal();});b.disabled=rehearsal.responses.some(r=>r.voiceId===id);group.append(b);}c.append(group);return c;}));
  const last=rehearsal.negotiations.at(-1);
  text('negotiation-copy',rehearsal.settled?`排練已結束：${last.choice==='obey'?'順從滑球・低外角，投手主導。':'說明速球・正中央的理由，劇本中的投手接納原方案，捕手主導。'}沒有送出正式投球。`:'原方案：速球・正中央。投手提議：滑球・低外角。沒有正式心理數值或隨機成功率。');
  $('obey').disabled=rehearsal.settled;$('persuade').disabled=rehearsal.settled;
  $('rehearsal-records').replaceChildren(...rehearsal.responses.map(r=>node('p',`${r.category}：${r.response}`)),...rehearsal.negotiations.map(n=>node('p',`協商：${n.choice==='obey'?'順從':'上丘溝通'}；最初 ${n.initial.type}／${n.initial.zone} → 最後 ${n.final.type}／${n.final.zone}；${n.leader==='pitcher'?'投手':'捕手'}主導。PROTOTYPE。`)));
}
function negotiate(choice){if(rehearsal.settled)return;rehearsal.negotiations.push({source:'PROTOTYPE_SCRIPT',choice,initial:{type:'fastball',zone:'middle-middle'},alternative:{type:'slider',zone:'low-away'},final:choice==='obey'?{type:'slider',zone:'low-away'}:{type:'fastball',zone:'middle-middle'},leader:choice==='obey'?'pitcher':'catcher',at:new Date().toISOString()});rehearsal.settled=true;persistRehearsal();}
function openRehearsal(){renderRehearsal();openDialog('rehearsal');}
async function automatic(run){
  if(!playing||run!==playRun||working||shown())return;
  if(state.reentry.available&&!seenOffers.has(state.reentry.token)){pause('前方有合法接管窗口，已停止快轉。');render();return;}
  if(!state.flow?.canContinue){pause();return;}
  const data=await invoke('continueMatch',{requestId:'auto:'+crypto.randomUUID(),flowToken:state.flow.token},{automatic:true});
  if(!playing||run!==playRun)return;
  if(!data||data.report.completed||data.view.livePA||shown()){pause();return;}
  renderLocks();
  timer=setTimeout(()=>automatic(run),$('reduced').checked?20:800/Number($('speed').value));
}
$('watch-play').addEventListener('click',()=>{if(working||!state.flow?.canContinue)return;playing=true;const run=++playRun;renderLocks();void automatic(run);});
$('watch-pause').addEventListener('click',()=>pause('已暫停。已送出的事件會先完成結算。'));
$('watch-step').addEventListener('click',()=>void invoke('continueMatch',{requestId:'step:'+crypto.randomUUID(),flowToken:state.flow.token}));
$('return-auto').addEventListener('click',()=>void invoke('returnDetailedSegment',{requestId:'return:'+crypto.randomUUID(),windowToken:state.returnToken}));
$('takeover').addEventListener('click',()=>void invoke('beginDetailedSegment',{requestId:'takeover:'+crypto.randomUUID(),windowToken:state.reentry.token}));
$('decline').addEventListener('click',()=>{seenOffers.add(state.reentry.token);render();});
$('enter-decision').addEventListener('click',()=>{decision=true;setPhase('decision');render();$('pitch-types').querySelector('button')?.focus();});
$('pitch').addEventListener('click',e=>{if(e.detail>1||!canPitch())return;void invoke('submitCatcherIntent',{requestId:'pitch:'+crypto.randomUUID(),viewToken:state.decision.viewToken,catcherIntent:$('intent').value,requestedPitchType:selectedType,requestedTargetZone:selectedZone});});
$('pitch').addEventListener('keydown',e=>{if(e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();}});
$('start-match').addEventListener('click',()=>void invoke('start'));
for(const id of ['save','report-save'])$(id).addEventListener('click',()=>void invoke('save'));
for(const id of ['load','pregame-load'])$(id).addEventListener('click',async()=>{const data=await invoke('load');if(data){closeIf('pregame');closeIf('postgame');if(data.alpha.mode==='PREGAME')openDialog('pregame');}});
$('next-match').addEventListener('click',async()=>{const data=await invoke('newMatch',{seed:2});if(data){closeIf('postgame');openDialog('pregame');}});
$('restart-match').addEventListener('click',async()=>{const data=await invoke('newMatch',{seed:2});if(data){const d=shown();if(d)d.close();openDialog('pregame');}});
$('retry').addEventListener('click',()=>{if(pending&&!working)void invoke(pending.method,pending.input,{retry:true});});
$('wrist-open').addEventListener('click',()=>openDialog('wristband'));
$('dugout-open').addEventListener('click',()=>openDialog('dugout'));
$('scope').addEventListener('click',()=>openDialog('scope-dialog'));
$('home-title').addEventListener('click',e=>{e.preventDefault();openDialog('scope-dialog');});
for(const id of ['edit-hypothesis','wrist-edit'])$(id).addEventListener('click',editNote);
$('note-save').addEventListener('click',async()=>{const value=$('note-text').value.trim();if(!value){$('note-text').focus();return;}const data=await invoke('note',{text:value,personId:state.matchup.batter.personId});if(data){closeIf('hypothesis');openDialog('wristband');}});
for(const id of ['rehearsal-open','dugout-rehearsal'])$(id).addEventListener('click',openRehearsal);
$('obey').addEventListener('click',()=>negotiate('obey'));$('persuade').addEventListener('click',()=>negotiate('persuade'));
$('restart-rehearsal').addEventListener('click',()=>{rehearsal={version:'PROTOTYPE_ONLY',responses:[],negotiations:[],settled:false};persistRehearsal();});
$('report-open').addEventListener('click',()=>{renderPostgame();openDialog('postgame');});
$('skip').addEventListener('click',()=>director.skip());
$('review-event').addEventListener('click',async()=>{if(working||!lastGroup.length&&!lastSummary)return;pause();working=true;setPhase('execution');renderLocks();if(lastSummary)await director.summary(lastSummary,()=>{},true);else await director.play(lastGroup,{replay:true});working=false;setPhase(state.view.livePA&&decision?'decision':'observation');render();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&director.active){e.preventDefault();director.skip();}});
try{state=await transport({method:'view'});render();text('status','正式來源已就緒。');if(state.alpha.mode==='PREGAME')openDialog('pregame');}catch(error){text('status','無法開啟比賽：'+error.message);}
