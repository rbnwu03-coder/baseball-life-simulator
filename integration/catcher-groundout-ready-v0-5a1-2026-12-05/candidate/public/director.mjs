// Presentation consumes committed DTOs only. This module has no transport,
// source of randomness, Runtime imports, or command-producing callbacks.
export class PresentationDirector {
 constructor({onPhase,onReveal,onEnd,reduced=()=>false}){this.onPhase=onPhase;this.onReveal=onReveal;this.onEnd=onEnd;this.reduced=reduced;this.active=false;this.cancelWait=null;this.skipping=false;this.run=0;this.history=[];}
 async wait(ms,run){if(this.reduced()||this.skipping||run!==this.run)return;await new Promise(resolve=>{const id=setTimeout(()=>{this.cancelWait=null;resolve();},ms);this.cancelWait=()=>{clearTimeout(id);this.cancelWait=null;resolve();};});}
 skip(){this.skipping=true;this.cancelWait?.();}
 cancel(){this.run++;this.skip();this.active=false;}
 async play(events,{replay=false,groundoutReady=false}={}){this.cancel();const run=this.run;this.skipping=false;this.active=true;const group=structuredClone(events);for(let i=1;i<group.length;i++)if(group[i].sequence<=group[i-1].sequence)throw Error('PRESENTATION_EVENT_ORDER_INVALID');
  const pitch=group.find(e=>e.type==='pitchCountResolved'),pa=group.find(e=>e.type==='plateAppearance');if(!pitch){this.active=false;this.onEnd();return;}
  this.history.push({eventIds:group.map(e=>e.eventId),replay});this.onPhase('execute',pitch);await this.wait(480,run);if(run!==this.run)return;this.onPhase('hold',pitch);await this.wait(220,run);if(run!==this.run)return;this.onReveal(pitch,pa);this.onPhase(pa?'complete':'reveal',pitch,pa);await this.wait(groundoutReady&&pa?.resolutionMode==='nativeDetailedGroundout'?100:pa?650:420,run);if(run!==this.run)return;this.active=false;this.onEnd();
 }
}

// S5.0C-G.2: read-only, explicitly selected committed Observation → display data.
// No Runtime imports, transport, RNG, physical coordinates or command callbacks.
export const historyZones=['high-inside','high-middle','high-away','middle-inside','middle-middle','middle-away','low-inside','low-middle','low-away'];
const historyZoneNames=['高內角','高中央','高外角','中內角','正中央','中外角','低內角','低中央','低外角'];
const historyTypeNames={fastball:'速球',slider:'滑球',changeup:'變速球',curveball:'曲球'};
const historyResults={ball:['B','壞球'],calledStrike:['S','見逃好球'],swingingStrike:['S','揮棒落空'],foul:['界','界外球'],foulTip:['擦','擦棒被捕'],ballInPlay:['進','擊球進場']};
const legacyHistoryLocations={'middle-middle':'middle-middle','outer-middle':'middle-away','outer-low':'low-away'};
export function historyLocation(location,rightHanded){
 if(!rightHanded)return null;
 if(Object.hasOwn(legacyHistoryLocations,location))return legacyHistoryLocations[location];
 const m=/^(inner|middle|outer)-(high|middle|low)-(core|strike|edge)$/.exec(location);
 return m?`${m[2]}-${({inner:'inside',middle:'middle',outer:'away'})[m[1]]}`:null;
}
export function mapPitchHistory(dto,state){
 const empty=message=>({pitches:[],message,windowId:null});
 if(state?.flow?.handedOff&&(state?.flow?.automaticPA>0||state?.flow?.status==='HALF_INNING_COMPLETE'))return empty('目前無可回顧的詳細投球（已進入自動比賽）');
 if(!['professional-catcher-observation/0.4-caught-third-strike','professional-catcher-observation/0.5-natural-fly-out','professional-catcher-observation/0.6-natural-groundout'].includes(dto?.version)||dto.window?.id!==state?.observationWindow?.id||dto.window?.matchId!==state?.view?.matchId||!Array.isArray(dto.pitches))return empty('正式詳細投球尚未取得');
 const rightHanded=state.targetOptions?.version==='professional-available-target-zones/0.1'&&state.targetOptions.matchId===dto.window.matchId&&state.targetOptions.window?.paId===dto.window.paId&&state.targetOptions.batter?.bats==='R'&&state.targetOptions.batter.actorId===dto.participants?.batter?.actorId;
 const identities=new Set();let lastSequence=-1;
 const pitches=[];
 for(const p of dto.pitches){
  if(p.pitchNumber!==pitches.length+1||p.matchId!==dto.window.matchId||p.paId!==dto.window.paId||!p.eventId||identities.has(p.eventId)||!Number.isInteger(p.eventSequence)||p.eventSequence<=lastSequence||p.eventSequence>dto.window.throughEventSequence||p.source?.kind!=='NATIVE_COMMITTED_EVENT'||p.source.eventId!==p.eventId||p.source.sequence!==p.eventSequence||p.source.record!=='GameRecord.professionalEvents')return empty('正式投球序列尚未取得');
  identities.add(p.eventId);lastSequence=p.eventSequence;
  const a=p.actualPitch||{},type=typeof a.pitchType==='string'?a.pitchType:'球種尚未取得',known=type==='fastball'||type==='slider',zone=historyLocation(a.location,rightHanded),r=Object.hasOwn(historyResults,p.pitchResult)?historyResults[p.pitchResult]:['?',String(p.pitchResult||'判定尚未取得')];
  pitches.push({number:p.pitchNumber,eventId:p.eventId,eventSequence:p.eventSequence,type,name:Object.hasOwn(historyTypeNames,type)?historyTypeNames[type]:type,shape:type==='fastball'?'circle':type==='slider'?'triangle':'diamond',color:known?(type==='fastball'?'#d94142':'#2867cc'):'#647485',velocity:Number.isFinite(a.velocity)?`${a.velocity} mph`:'球速尚未取得',judgment:r[0],result:r[1],action:p.batterAction==='swing'?'打者揮棒':p.batterAction==='take'?'打者未揮棒':'出棒資訊尚未取得',zone,location:zone?`${historyZoneNames[historyZones.indexOf(zone)]}分類（${a.location}）`:`位置未取得${typeof a.location==='string'?`（正式分類：${a.location}）`:''}`});
 }
 return {pitches,message:pitches.length?`本打席 ${pitches.length} 球 · 唯讀歷史${dto.paOutcome?' · 打席已結束':''}`:'本打席尚無已提交投球',windowId:dto.window.id};
}
export function createPitchHistoryOverlay({onToggle}){
 const $=id=>document.getElementById(id),toggle=$('pitch-history-toggle'),overlay=$('pitch-history-overlay'),grid=$('pitch-history-grid'),tray=$('pitch-history-unlocated'),tooltip=$('pitch-history-tooltip');
 let open=false,key=null,display={pitches:[]},pinned=null;
 const node=(tag,content)=>{const n=document.createElement(tag);if(content!==undefined)n.textContent=content;return n;};
 function hideTooltip(){tooltip.hidden=true;pinned=null;}
 function show(p,b,pin=false){
  pinned=pin?p.eventId:null;tooltip.replaceChildren(node('strong',`第 ${p.number} 球｜${p.name}`),node('span',p.velocity),node('span',`${p.result}（${p.judgment}） · ${p.action}`),node('span',`實投：${p.location}`),node('small','分類格內錯開僅供辨識，非精準落點'));
  for(const marker of overlay.querySelectorAll('[data-history-pitch]'))marker.removeAttribute('aria-describedby');
  b.setAttribute('aria-describedby',tooltip.id);tooltip.hidden=false;
 }
 function marker(p){
  const b=node('button');b.type='button';b.className='pitch-history-marker';b.dataset.historyPitch=String(p.number);b.dataset.eventId=p.eventId;b.dataset.pitchType=p.type;b.dataset.zone=p.zone||'unlocated';b.setAttribute('aria-label',`第 ${p.number} 球，${p.name}，${p.velocity}，${p.result}，${p.action}，${p.location}`);
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 40 40');svg.setAttribute('aria-hidden','true');
  const shape=document.createElementNS(ns,p.shape==='circle'?'circle':'polygon');
  if(p.shape==='circle'){shape.setAttribute('cx','20');shape.setAttribute('cy','20');shape.setAttribute('r','18');}else shape.setAttribute('points',p.shape==='triangle'?'20,1 39,38 1,38':'20,1 39,20 20,39 1,20');
  shape.setAttribute('fill',p.color);shape.setAttribute('stroke','#fff');shape.setAttribute('stroke-width','1.5');svg.append(shape);
  const number=document.createElementNS(ns,'text');number.setAttribute('x','20');number.setAttribute('y',p.shape==='triangle'?'29':'26');number.setAttribute('text-anchor','middle');number.setAttribute('fill','white');number.setAttribute('font-size','18');number.setAttribute('font-weight','800');number.textContent=String(p.number);svg.append(number);
  const badge=node('span',p.judgment);badge.className='pitch-history-judgment';b.append(svg,badge);
  b.addEventListener('pointerenter',()=>show(p,b));b.addEventListener('pointerleave',()=>{if(!pinned)tooltip.hidden=true;});b.addEventListener('focus',()=>show(p,b));b.addEventListener('blur',()=>{if(!pinned)tooltip.hidden=true;});
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();show(p,b,true);});
  b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();show(p,b,true);}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hideTooltip();}});
  return b;
 }
 function setOpen(value){open=value;document.body.dataset.pitchHistory=String(open);overlay.hidden=!open;$('target-zone-grid').hidden=open&&overlay.dataset.detached!=='true';$('target-zone-grid').inert=open;$('target-zone-caption').hidden=open&&overlay.dataset.detached!=='true';toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'關閉球路歷史 · 回到配球':'上一球資訊／球路歷史';hideTooltip();onToggle();}
 toggle.addEventListener('click',()=>setOpen(!open));
 document.addEventListener('keydown',e=>{if(open&&e.key==='Escape'&&!document.querySelector('dialog[open]')){e.preventDefault();e.stopImmediatePropagation();if(!tooltip.hidden){hideTooltip();}else{setOpen(false);toggle.focus();}}},true);
 return {get open(){return open;},render(dto,state){
   display=mapPitchHistory(dto,state);$('pitch-history-status').textContent=open?display.message:'';
   const next=JSON.stringify(display);if(next===key)return;key=next;hideTooltip();grid.replaceChildren();tray.replaceChildren();
   for(let i=0;i<historyZones.length;i++){const cell=node('div');cell.className='pitch-history-cell';cell.dataset.historyZone=historyZones[i];cell.setAttribute('aria-label',historyZoneNames[i]);cell.append(node('small',historyZoneNames[i]));const group=node('div');group.className='pitch-history-group';for(const p of display.pitches.filter(p=>p.zone===historyZones[i]))group.append(marker(p));cell.append(group);grid.append(cell);}
   for(const p of display.pitches.filter(p=>!p.zone))tray.append(marker(p));if(!tray.childElementCount)tray.append(node('small','無未定位投球'));
  },lock(busy){toggle.disabled=busy;if(open)for(const id of ['confirm','retry','challenge','expand','type-fastball','type-slider','automatic-calling','continue-match'])$(id).disabled=true;if(open)for(const b of document.querySelectorAll('[data-target-zone]'))b.disabled=true;}};
}

// Read-only presentation of the Host's committed regulation-game DTO.
export function flowText(f){
 if(!f)return '本打席已完成。';if(f.status==='DETAILED_ACTIVE')return '詳細配球進行中；本打席使用正式 Native 投球。';if(f.status==='DETAILED_PA_SETTLED')return '詳細打席已正式結算；可保存或返回自動模式。';
 if(f.completed)return '比賽已正式完成；最終比分 '+f.scores.away+' : '+f.scores.home+'。可保存並查看正式賽果。';
 if(f.status==='SOURCE_BLOCKED')return '比賽已停在正式規則邊界；目前賽制未提供後續處理，可保存此局面。';
 if(f.status==='HALF_INNING_COMPLETE')return '上一半局已正式結束，已換邊至 '+f.inning+'局'+f.half+'；'+(f.playerTeamAtBat?'隊友進攻，':'')+'目前 '+f.outs+' 出局，打者 '+f.nextBatterName+'。';
 if(f.status==='AUTOMATIC_LIMIT_REACHED')return '自動步進已達本輪上限；保留正式局面，可存檔。';
 const names={single:'一壘安打',double:'二壘安打',triple:'三壘安打',homeRun:'全壘打',walk:'保送',strikeout:'三振',out:'出局',productiveOut:'推進出局',doublePlay:'雙殺'};
 const recent=f.lastAutomaticPA?'上一自動打席：'+(names[f.lastAutomaticPA.result]||f.lastAutomaticPA.result)+'。':'';
 return recent+(f.status==='THIRD_OUT_COMMITTED'?'已正式記錄第三個出局；繼續模擬以完成半局換邊。':(f.playerTeamAtBat?'隊友進攻；':'自動守備；')+'本半局自動完成 '+f.automaticPAInHalf+' 打席，目前 '+f.outs+' 出局，打者 '+f.nextBatterName+'。');
}
export const flowButtonLabel=f=>f?.status==='THIRD_OUT_COMMITTED'?'繼續模擬・正式換邊':'繼續模擬';
export const pitchCountLabel=(n,f)=>f?.automaticPA?'詳細 '+n+' 球 · 自動 '+f.automaticPA+' 打席':n?'已完成 '+n+' 球':'第一球・準備配球';
export const matchStatus=state=>state.flow?.completed?'正式完賽':state.view.livePA?'主隊守備・打席進行中':state.flow?.status==='SOURCE_BLOCKED'?'規則邊界・已停止':state.flow?.status==='THIRD_OUT_COMMITTED'?'三出局・準備換邊':state.flow?.playerTeamAtBat?'隊友進攻・逐打席模擬':'自動守備・逐打席推進';
export const flowScene=state=>({kicker:state.flow?.completed?'正式賽果':state.flow?.playerTeamAtBat?'隊友進攻 / 逐打席':state.flow?.automaticPA?'自動比賽 / 逐打席':'詳細打席已完成',title:state.flow?.completed?'比賽已正式完成。':state.flow?.status==='THIRD_OUT_COMMITTED'?'三出局。':state.flow?.playerTeamAtBat?'隊友正在進攻。':state.flow?.automaticPA?'自動打席已完成。':'詳細打席已正式結算。',copy:flowText(state.flow)});
export const batterLabel=f=>f?.handedOff?'目前打者':'本打席打者';
export const catcherLabel=state=>state.view.livePA?'你・捕手':'捕手';

export function renderInningContext(state){
 const f=state.flow,final=!!f?.completed,offense=!!f?.playerTeamAtBat&&!state.view.livePA&&!final;
 document.body.dataset.playerOffense=String(offense);
 document.body.dataset.gameComplete=String(final);
 for(const selector of ['.callingbar','.automatic-calling'])document.querySelector(selector).hidden=offense||final;
 let panel=document.getElementById('offense-summary');
 if(!panel){panel=document.createElement('section');panel.id='offense-summary';panel.setAttribute('aria-label','隊友進攻模擬資訊');panel.setAttribute('aria-live','polite');for(const tag of ['h2','p','p','p','p'])panel.append(document.createElement(tag));document.querySelector('.field-art').append(panel);}
 panel.hidden=!offense;
 if(offense){const lines=panel.children,names={single:'一壘安打',double:'二壘安打',triple:'三壘安打',homeRun:'全壘打',walk:'保送',strikeout:'三振',out:'出局',productiveOut:'推進出局',doublePlay:'雙殺'};
  lines[0].textContent='隊友進攻 · '+f.inning+'局'+f.half;
  lines[1].textContent=f.offenseClubName+' 進攻 ／ '+f.defenseClubName+' 守備';
  lines[2].textContent='比分 '+f.scores.away+' : '+f.scores.home+' · '+f.outs+' 出局 · '+f.runners.map((r,i)=>(i+1)+'壘'+(r?'有人':'空壘')).join('／');
  lines[3].textContent='目前打者：'+f.nextBatterName;
  lines[4].textContent=f.lastAutomaticPA?'上一正式打席（'+f.lastAutomaticPA.inning+'局'+f.lastAutomaticPA.half+'）：'+f.lastBatterName+' · '+(names[f.lastAutomaticPA.result]||f.lastAutomaticPA.result):'尚無自動打席結果。';
  document.getElementById('window-label').textContent='自動比賽';document.getElementById('decision-title').textContent='隊友進攻，繼續模擬下一打席。';document.getElementById('settled-result').textContent=f.status==='THIRD_OUT_COMMITTED'?'三出局，準備正式換邊。':'以正式打席結果推進，不逐球配球。';
 }
 const stats=document.querySelector('.strikeout-stat-row');if(stats)stats.hidden=offense||final;
 const detailedStats=document.querySelector('#complete .stat-row');if(detailedStats)detailedStats.hidden=final;
 if(final){document.querySelector('#complete h2').textContent='比賽已正式完成';document.getElementById('decision-title').textContent='正式賽果已確定，可保存比賽。';document.getElementById('settled-result').textContent='最終比分 '+f.scores.away+' : '+f.scores.home;}
 renderFinalResult(state);
}

function renderFinalResult(state){
 const f=state.flow,finished=!!f?.completed;
 let panel=document.getElementById('game-final-summary');
 if(!panel){panel=document.createElement('section');panel.id='game-final-summary';panel.setAttribute('aria-label','正式比賽結果');panel.setAttribute('aria-live','polite');document.querySelector('.field-art').append(panel);}
 panel.hidden=!finished;if(!finished)return;
 const node=(tag,content)=>{const n=document.createElement(tag);if(content!==undefined)n.textContent=content;return n;};
 panel.replaceChildren(node('h2','比賽已正式完成'),node('p',state.overview.clubs.away+' '+f.scores.away+' : '+f.scores.home+' '+state.overview.clubs.home));
 const outcome=node('p',f.finalWinnerName?f.finalWinnerName+' 獲勝':'正式賽果已寫入');outcome.id='final-outcome';panel.append(outcome);
 const table=node('table');table.id='final-line-score';table.setAttribute('aria-label','正式各局得分');
 const header=node('tr');header.append(node('th','球隊'));
 const innings=Array.isArray(f.lineScore)?f.lineScore:[];
 for(let i=0;i<innings.length;i++)header.append(node('th',String(innings[i].inning??i+1)));header.append(node('th','R'));table.append(header);
 for(const team of ['away','home']){const row=node('tr');row.append(node('th',state.overview.clubs[team]));for(const line of innings){const runs=line[team+'Runs'];row.append(node('td',runs===null?'—':runs??'—'));}row.append(node('td',f.scores[team]));table.append(row);}panel.append(table);
 const totals=node('div');totals.id='final-team-statistics';panel.append(totals);
 for(const team of ['away','home']){const total=f.teamTotals?.[team];if(!total)continue;const values=[['runs','得分'],['hits','安打'],['errors','已歸屬失誤']].flatMap(([key,label])=>Number.isFinite(total[key])?[label+' '+total[key]]:[]);if(values.length)totals.append(node('p',state.overview.clubs[team]+'：'+values.join(' · ')));}
 panel.append(node('small','守備 PO／A／E 僅含正式歸屬事件，目前尚非完整守備 Box Score。'));
 panel.append(node('small','各局得分及球隊統計來自正式比賽紀錄；— 表示未進行。'));
}
