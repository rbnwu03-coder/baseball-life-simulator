import {createAudio} from './pitch-playback.mjs';
import {setupField} from './series-scene.mjs';
import {typeNames,zoneNames,resultNames,screenColumns} from './scene.mjs';

const $=id=>document.getElementById(id);
const token=document.querySelector('meta[name=session-token]').content;
const result=x=>resultNames[x]||x;
const sideText=p=>({R:'右打',L:'左打',S:'左右開弓'})[p.bats];
const endText={walkOff:'九下再見',homeAheadAfterTop:'主隊領先，免打九下',awayAheadAfterBottom:'九局客勝',exhibitionDraw:'九局和局'};
const typeText=t=>typeNames[t]||t;
const node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const text=(id,value)=>$(id).textContent=value;
const locationText=e=>{
  const r=e.actual.region;
  const side=r.horizontal==='middle'?'中央':(r.horizontal==='inner')===(e.bats==='R')?'內角':'外角';
  return ({high:'高',middle:'中',low:'低'}[r.vertical])+side+(['chasePitch','clearBall'].includes(r.pitchLocationClass)?'帶外':'');
};
const describe=e=>typeText(e.actual.type)+'・'+locationText(e)+'，'+(e.action==='swing'?'揮棒':'放過')+'，'+result(e.pitchResult);
const playText=e=>{
  const d=e.defense;if(!d)return '';
  const position={LF:'左外野',CF:'中外野',RF:'右外野','2B':'二壘','3B':'三壘',SS:'游擊'}[d.position];
  return {catch:position+'手接殺',airOut:'空中球出局',throwFirst:position+'手傳一壘刺殺',doublePlay:'二壘封殺後傳一壘雙殺',
    safe:'安打落地',overFence:'越過全壘打牆'}[d.kind]||'';
};
const names=s=>new Map([...s.lineups.home,...s.lineups.away].map(p=>[p.id,p.name]));
const data=async q=>{
  const res=await fetch('/series-rpc',{method:'POST',headers:{'Content-Type':'application/json','X-Session-Token':token},body:JSON.stringify(q)});
  const body=await res.json();if(!res.ok)throw Error(body.error||res.statusText);return body.data;
};
let s,field,busy=false,auto=false,timer,zone='middle-middle',lastVisible=null;
const reduced=$('reduce');reduced.checked=matchMedia('(prefers-reduced-motion: reduce)').matches;
const audio=createAudio(()=>$('voice').checked,()=>$('sound').checked,()=>auto||reduced.checked);
$('sound').onchange=()=>{$('sound').checked?audio.unlock():audio.cancel();};
$('voice').onchange=()=>{if(!$('voice').checked)audio.cancel();};
function list(parent,items){const ul=node('ul');for(const item of items)ul.append(node('li',item));parent.append(ul);}
function table(parent,headers,rows){
  const wrap=node('div'),tbl=node('table'),thead=tbl.createTHead().insertRow();wrap.className='table-wrap';
  for(const h of headers)thead.append(node('th',h));
  const body=tbl.createTBody();for(const values of rows){const tr=body.insertRow();for(const v of values)tr.insertCell().textContent=v??'—';}
  wrap.append(tbl);parent.append(wrap);
}
function lineScore(parent,lines,totals,teamIds){
  const awayTeamId=teamIds?.awayTeamId||s?.scheduleContext?.awayTeamId;
  const homeTeamId=teamIds?.homeTeamId||s?.scheduleContext?.homeTeamId;
  const awayName=s?.teams?.[awayTeamId]?.name||'客隊';
  const homeName=s?.teams?.[homeTeamId]?.name||'主隊';
  table(parent,['球隊',...lines.map(l=>l.inning),'R','H'],[
    [awayName,...lines.map(l=>l.awayRuns),totals.away.runs,totals.away.hits],
    [homeName,...lines.map(l=>l.homeNotPlayed?'×':l.homeRuns),totals.home.runs,totals.home.hits]]);
}
function priorText(id){
  const d=s.career.dossier;if(!d)return '';
  if(d.choice==='battery'){
    const pitcher=s.career.pitcherNames?.[d.pitcherId]?.name||d.pitcherId||'投手';
    return pitcher+'賽後核對 · 第 '+d.number+' 場：'+d.rows.map(r=>typeText(r.type)+' '+r.onClass+'/'+r.count+' 球符合要求的球路區帶').join('；');
  }
  if(d.choice==='backup-catcher-talk')return '葉進賽前會談 · 林衡仍為正式捕手；本次無正式換捕手或換投事件。';
  const rows=d.rows.find(r=>r.id===id)?.observations||[];
  return '杜教練影片 · 第 '+d.number+' 場：'+(rows.length?rows.length+' 球可查，最近一次'+typeText(rows.at(-1).type)+'為'+result(rows.at(-1).result)+'。':'這名打者沒有可查的逐球樣本。');
}
function renderLineup(){
  const ul=node('ol');ul.className='lineup-list';
  const opponentSide=s.scheduleContext?.awayTeamId===s.playerTeamId?'home':'away';
  s.lineups[opponentSide].forEach((p,i)=>{const li=node('li',(i+1)+'　'+p.name+' · '+p.position+' · '+sideText(p));
    li.append(node('small',s.pa.filter(a=>a.batterId===p.id&&a.inning<=6).map(a=>a.inning+'局 '+result(a.result)).join(' ／ ')));ul.append(li);});
  $('lineup').replaceChildren(ul);
}
function renderZones(){
  $('zones').replaceChildren();
  field.aimAt(zone,s.stance);
  for(const height of ['high','middle','low'])for(const col of screenColumns(s.stance)){
    const value=height+'-'+col,btn=node('button',zoneNames[value]);btn.type='button';btn.dataset.zone=value;
    btn.setAttribute('aria-pressed',zone===value);btn.onclick=()=>{zone=value;renderZones();};$('zones').append(btn);
  }
}
function locks(){
  const inMatch=s?.stage==='match',manual=inMatch&&!s.attack&&!auto;
  $('call-fields').disabled=busy||!manual;$('auto-pa').disabled=busy||!manual;
  $('auto').disabled=!inMatch||s.attack;
  $('change-pitcher').disabled=busy||!s.substitutionAllowed||!(s.eligiblePitchers||[]).length;
  const select=$('midgame-pitcher');
  select.disabled=busy||!s.substitutionAllowed||!(s.eligiblePitchers||[]).length;
  select.replaceChildren(new Option(s.substitutionBlockedReason||'選擇接替投手',''));
  for(const pitcher of s.eligiblePitchers||[])select.append(new Option(pitcher.name,pitcher.id));
  for(const id of ['start','film','meeting','next','save','wrist','dugout','field-wrist','archive','replay','backup-catcher-action'])$(id).disabled=busy;
  $('load').disabled=busy||!s?.checkpoint;
}
function render(){
  const pre=s.stage==='pregame',live=s.stage==='match',post=!pre&&!live;
  text('away-team-name',s.teams[s.scheduleContext?.awayTeamId]?.name||'客隊');
  text('home-team-name',s.teams[s.scheduleContext?.homeTeamId]?.name||'主隊');
  $('pre').hidden=!pre;$('live').hidden=!live;$('post').hidden=!post;
  document.body.dataset.stage=s.stage;
  const scheduleName=s.series?.name||'職業試賽';
  text('game-number',scheduleName+' · 第 '+s.number+' 場');
  text('inning',post?'終場':s.inning+' 局'+s.half);
  text('score',s.scores.away+' – '+s.scores.home);
  text('counts',s.count.balls+' ／ '+s.count.strikes+' ／ '+s.outs);
  const byId=names(s);
  text('runners',s.runners.map((r,i)=>r?['一','二','三'][i]+'壘 '+byId.get(r):'').filter(Boolean).join('、')||'空壘');
  if(pre){renderLineup();text('pregame-info',priorText(s.batter.id));}
  if(live){
    if([...$('type').options].map(o=>o.value).join()!==s.types.join())
      $('type').replaceChildren(...s.types.map(t=>new Option(typeText(t),t)));
    text('battery',s.attack?'我方打擊 · 自動模擬':'投捕搭檔　'+s.pitcher.name+' × 林衡');
    text('call-caption','給'+s.pitcher.name+'的暗號');
    text('opponent',(s.attack?'我方 ':'對手 ')+(s.order[s.attack?'home':'away']+1)+' 棒　'+s.batter.name+' · '+sideText(s.batter));
    text('read-title',s.batter.name+'的打席');
    const abs=s.pa.filter(a=>a.batterId===s.batter.id);
    text('six','前六局　'+abs.filter(a=>a.inning<=6).map(a=>a.inning+'局 '+result(a.result)).join(' ／ '));
    text('latest-pa','本場 '+s.playerLines[s.batter.id].batting.AB+' 打數、'+s.playerLines[s.batter.id].batting.H+' 安打');
    text('prior',s.attack?'':priorText(s.batter.id));
    const note=s.career.notes.filter(n=>n.batterId===s.batter.id).at(-1);text('hypothesis',note?'我的判讀　'+note.text:'');
    text('auto',auto?'接手逐球配球':'自動守備');renderZones();
    $('field').style.display=s.attack?'none':'block';$('offense-board').hidden=!s.attack;
    if(s.attack){
      const board=$('offense-board');board.replaceChildren(node('h2',s.batter.name+' 上場打擊'));
      lineScore(board,s.lines,s.totals);text('beat','我方打席自動結算');
    }else{field.ready(s.stance);text('beat',auto?'守備自動配球':'捕手就位');}
    const e=lastVisible||s.lastPitch;
    const actualPitcher=s.career.pitcherNames?.[e?.pitcherId]?.name||byId.get(e?.pitcherId)||e?.pitcherId||'投手';
    text('receipt',e?['上一球　'+byId.get(e.batterId)+'　第 '+e.number+' 球',actualPitcher+'接納 '+typeText(e.accepted.type)+'・'+zoneNames[e.accepted.zone]+' → 實投 '+describe(e),e.actual.velocity+' mph',playText(e),e.afterCount.balls+' 壞 '+e.afterCount.strikes+' 好'].filter(Boolean).join('　'):'尚未投出第七局第一球。');
    $('replay').hidden=!e||s.attack;
    const a=s.pa.at(-1);text('last-pa',a?'最近完成打席　'+a.inning+' 局'+a.half+'　'+byId.get(a.batterId)+'　'+result(a.result):'');
  }
  if(post){
    text('final-title',endText[s.ending]+'　'+s.scores.away+' – '+s.scores.home);
    $('box').replaceChildren();lineScore($('box'),s.lines,s.totals);
    const final=s.pa.at(-1);$('box').append(node('p','最後打席　'+final.inning+'局'+final.half+'　'+byId.get(final.batterId)+'　'+result(final.result)));
    $('decision').hidden=s.stage!=='postgame';$('next').hidden=s.stage!=='between';
    const pitchParticipants=[...new Set(s.pitches.map(e=>e.pitcherId))].map(id=>s.career.pitcherNames?.[id]?.name||id).join('、');
    text('source','本場留下 '+s.pitches.length+' 筆逐球紀錄，實際投手：'+(pitchParticipants||'尚無逐球資料')+'。兩種整理方式會提供不同的下場資料。');
    const batteryPitcherId=s.pitches.at(-1)?.pitcherId;
    const batteryName=s.career.pitcherNames?.[batteryPitcherId]?.name||batteryPitcherId;
    $('meeting').disabled=busy||!batteryPitcherId;
    text('meeting-title',batteryName?'和'+batteryName+'核對暗號':'無可用投手會談');
    text('meeting-caption',batteryPitcherId?'下場只比較本場該投手的要求與實投紀錄。':'本場沒有可支援的正式逐球來源。');
    text('aftermath',s.stage==='between'?(s.career.choice==='film'?'杜教練已剪輯本場打者反應，下場護腕可查。':
      s.career.choice==='battery'?((s.career.discussions?.at(-1)?.pitcherId&&s.career.pitcherNames?.[s.career.discussions.at(-1).pitcherId]?.name)||'投手')+'已整理本場配球與執行紀錄，下場可對照球路。':
      s.career.choice==='backup-catcher-talk'?'葉進會談已保存，林衡仍為正式捕手。':''):'');
  }
  locks();
}
function schedule(){
  clearTimeout(timer);
  if(!busy && !$('drawer').open && s.stage==='match' && (auto||s.attack))
    timer=setTimeout(()=>command(s.attack?'autoPA':'autoPitch'),s.attack?550:400);
}
async function command(method,input={}){
  if(busy)return;
  clearTimeout(timer);busy=true;locks();text('notice','等待正式回執…');
  try{
    const before=s,next=await data({id:crypto.randomUUID(),revision:s.revision,method,input});
    if(method==='pitch'||method==='autoPitch'){
      lastVisible=next.lastPitch;
      await field.play(lastVisible,{reduced:reduced.checked,quick:method==='autoPitch',audio});
    } else if(method==='autoPA'||method==='load')lastVisible=next.lastPitch;
    if(method==='next'||method==='load'||method==='start'){lastVisible=next.lastPitch;auto=false;}
    s=next;
    text('notice',method==='save'?'已建立存檔點。':method==='load'?'已載入存檔點。':
      method==='note'?'已保存私人判讀。':before.stage!==s.stage?'進度已儲存。':'');
  }catch(e){
    auto=false;try{s=await data({method:'view'});lastVisible=s.lastPitch;}catch{}
    text('notice','操作未能確認，請核對目前局面。'+e.message);
  }finally{busy=false;render();schedule();}
}
function drawer(title){
  clearTimeout(timer);$('drawer-content').replaceChildren();text('drawer-title',title);$('drawer').showModal();return $('drawer-content');
}
function showWrist(){
  const el=drawer('捕手護腕'), id=s.batter.id;
  el.append(node('h3',s.batter.name+' · 本場正式打席'));
  list(el,s.pa.filter(a=>a.batterId===id).map(a=>a.inning+'局'+a.half+'　'+result(a.result)+(a.mode==='compressed'?'（打席模擬，無逐球紀錄）':'')));
  const prior=s.career.witnessed;
  el.append(node('h3','捕手親歷 · 前場交手'),node('p',prior.length?'截至上場終場，共 '+prior.length+' 球。':'此前沒有對此人的逐球觀察。'));
  list(el,prior.map(e=>'第 '+e.number+' 場 '+e.inning+' 局 '+e.count.balls+' 壞 '+e.count.strikes+' 好　'+typeText(e.type)+' '+e.location+'　'+result(e.result)+'　'+e.event));
  const seen=s.pitches.filter(e=>e.batterId===id);
  el.append(node('h3','本場已投球'),node('p','逐球樣本 '+seen.length+' 球，揮棒 '+seen.filter(e=>e.action==='swing').length+' 次，揮空 '+seen.filter(e=>e.pitchResult==='swingingStrike').length+' 次。'));
  list(el,seen.map(e=>e.inning+'局　第 '+e.number+' 球　'+describe(e)+'　'+playText(e)));
  const d=s.career.dossier;
  for(const type of s.types){
    const sample=[...prior,...seen.map(e=>({type:e.actual.type,action:e.action}))].filter(e=>e.type===type);
    const swings=sample.filter(e=>e.action==='swing').length;
    el.append(node('p',typeText(type)+'：揮棒 '+swings+'／放過 '+(sample.length-swings)+'。'+(sample.length<4?'樣本不足，暫無判讀。':swings>sample.length/2?'初步判讀：較常出棒。':'初步判讀：較常觀望。')));
  }
  if(d){el.append(node('h3','賽後帶來的情報'),node('p',priorText(id)));
    if(d.choice==='film')for(const r of d.rows){
      const details=node('details');details.open=r.id===id;details.append(node('summary',r.name+' · '+r.observations.length+' 球'));
      list(details,r.observations.map(e=>e.inning+'局　'+typeText(e.type)+'　'+result(e.result)));el.append(details);
    }
  }
  if(!s.attack){
    const input=node('textarea');input.maxLength=1000;input.setAttribute('aria-label','私人判讀');
    const prev=s.career.notes.filter(n=>n.batterId===id).at(-1);input.value=prev?.text||'';
    const save=node('button','保存私人判讀');save.onclick=()=>{if(input.value.trim()){$('drawer').close();command('note',{text:input.value});}};
    el.append(node('h3','我的判讀'),input,save);
  }
}
function showArchive(){
  const el=drawer('職涯紀錄'),c=s.career;
  const pitcherMeetings=c.people.pitcher.byId||{};
  el.append(node('p','林衡完賽 '+c.people.catcher.games+' 場 · 杜教練影片檢討 '+c.people.coach.reviews+' 次'));
  el.append(node('p','投捕會談：'+Object.entries(pitcherMeetings).map(([id,n])=>(c.pitcherNames?.[id]?.name||id)+' '+n+' 次').join('；')||'尚無投捕會談'));
  for(const a of c.archive.toReversed()){
    const details=node('details');details.open=a===c.archive.at(-1);
    details.append(node('summary','第 '+a.number+' 場　'+endText[a.ending]+'　'+a.result.finalScore.away+' – '+a.result.finalScore.home));
    lineScore(details,a.lines,a.totals,{awayTeamId:a.awayTeamId,homeTeamId:a.homeTeamId});
    if(a.choice)details.append(node('p','賽後行動　'+(a.choice==='film'?'和杜教練看影片':
      a.choice==='battery'?'投手核對暗號':'與葉進會談')));
    table(details,['對手','PA','AB','H','BB','SO','RBI'],a.lineup.map(p=>[p.name,...['PA','AB','H','BB','SO','RBI'].map(k=>a.players[p.id].batting[k])]));
    const participantRows=(a.pitcherParticipants||[]).map(p=>{
      const line=a.players[p.id]?.pitching;
      return line?(c.pitcherNames?.[p.id]?.name||p.name||p.id)+'　面對 '+(line.BF??'—')+' 人次、'+(line.outsRecorded??'—')+' 個出局、'+(line.SO??'—')+' 次三振、'+(line.BB??'—')+' 次四壞':
        (c.pitcherNames?.[p.id]?.name||p.name||p.id)+'　成績未結算';
    });
    details.append(node('p',participantRows.length?'投手參與者：'+participantRows.join('；'):'投手參與者資料未提供'));
    el.append(details);
  }
}
$('start').onclick=()=>command('start');$('pitch').onclick=()=>command('pitch',{type:$('type').value,zone,intent:$('intent').value});
$('backup-catcher-action').onclick=()=>command('substituteCatcher',{catcherId:'backup'});
$('change-pitcher').onclick=()=>{const id=$('midgame-pitcher').value;if(id)command('substitutePitcher',{pitcherId:id});};
$('auto-pa').onclick=()=>command('autoPA');$('auto').onclick=()=>{auto=!auto;text('auto',auto?'接手逐球配球':'自動守備');locks();schedule();};
$('film').onclick=()=>command('choose',{choice:'film'});$('meeting').onclick=()=>command('choose',{choice:'battery'});
$('next').onclick=()=>command('next');$('save').onclick=()=>command('save');$('load').onclick=()=>command('load');
$('skip').onclick=()=>field.skip();
$('replay').onclick=async()=>{if(busy)return;clearTimeout(timer);busy=true;locks();try{await field.play(lastVisible||s.lastPitch,{reduced:reduced.checked});}finally{busy=false;render();schedule();}};
$('dugout').onclick=()=>{
  const el=drawer('休息區會談紀錄');
  if(!s.career.discussions.length)el.append(node('p','尚無賽後會談。'));
  for(const d of s.career.discussions){
    const title=d.choice==='film'?'杜教練影片':d.choice==='backup-catcher-talk'?'葉進會談':
      (s.career.pitcherNames?.[d.pitcherId]?.name||d.pitcherId||'投手')+'暗號核對';
    el.append(node('h3','第 '+d.number+' 場 · '+title));
    if(d.choice==='film')list(el,d.rows.map(r=>r.name+'：'+r.observations.length+' 球，揮棒 '+r.observations.filter(e=>e.action==='swing').length+' 次'));
    else if(d.choice==='battery')list(el,d.rows.map(r=>typeText(r.type)+'：區帶符合 '+r.onClass+'／'+r.count+' 球　'+(r.sourceEvent||'無樣本')));
    else if(d.choice==='backup-catcher-talk')el.append(node('p','會談來源：賽前；林衡仍為正式捕手；無換捕／換投／觀察資料。'));
  }
};
$('field-wrist').onclick=showWrist;$('wrist').onclick=showWrist;$('archive').onclick=showArchive;$('close').onclick=()=>$('drawer').close();$('drawer').onclose=schedule;
try{[s,field]=await Promise.all([data({method:'view'}),setupField()]);render();text('notice','');schedule();}
catch(e){text('notice','無法載入職涯。'+e.message);}
