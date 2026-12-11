import {flowText,flowButtonLabel,pitchCountLabel,matchStatus,flowScene,batterLabel,catcherLabel,renderInningContext} from './director.mjs';
import {createLayerManager} from './shell.mjs';
import {PresentationDirector,createPitchHistoryOverlay} from './director.mjs';
import {createCommentary} from './commentary.mjs';
const commentary=createCommentary();

// Presentation coordinates only. No Runtime, Tactical, RNG or command inputs.
// The categorical target controls are a sibling of .field-art; never project them here.
const stagePresentation = {
 width:1200, height:500, vanishingX:600, horizon:90,
 focalLength:560, cameraHeight:320, gridSpacing:160, depthSpacing:200, horizonGap:18,
 actors:{
  // sourceScale normalizes the existing silhouettes to world units per SVG pixel.
  pitcher:{x:0,depth:1150,sourceScale:.9*1150/560,anchor:[602,334],label:[-20,12]},
  batter:{x:165,depth:500,sourceScale:.84*500/560,anchor:[885,607],label:[72,-110]},
  catcher:{x:-100,depth:470,sourceScale:.87*470/560,anchor:[469,630],label:[-150,-15]}
 }
};
function renderStage(config){
 const {width,height,vanishingX,horizon,focalLength,cameraHeight,gridSpacing,depthSpacing,horizonGap,actors}=config;
 const project=(x,depth)=>[vanishingX+focalLength*x/depth,horizon+focalLength*cameraHeight/depth];
 const near=focalLength*cameraHeight/(height-horizon),far=focalLength*cameraHeight/horizonGap;
 const svgNS='http://www.w3.org/2000/svg',grid=document.getElementById('ground-grid');
 const line=(x1,y1,x2,y2)=>{const n=document.createElementNS(svgNS,'line');for(const [key,value] of Object.entries({x1,y1,x2,y2}))n.setAttribute(key,value);n.setAttribute('vector-effect','non-scaling-stroke');grid.append(n);};
 grid.replaceChildren();
 // Equal world-space intervals projected through a single camera. Distant rows converge.
 for(let x=-gridSpacing*16;x<=gridSpacing*16;x+=gridSpacing){const end=project(x,near);line(vanishingX,horizon,...end);}
 for(let depth=near;depth<=far;depth+=depthSpacing){const y=project(0,depth)[1];line(-width*5,y,width*6,y);}
 for(const id of ['ground-plane','grid-mask']){const n=document.getElementById(id);n.setAttribute('y',horizon);n.setAttribute('height',height-horizon);}
 for(const [role,actor] of Object.entries(actors)){
  const [x,y]=project(actor.x,actor.depth);
  document.getElementById('actor-'+role).setAttribute('transform',`translate(${x} ${y}) scale(${focalLength*actor.sourceScale/actor.depth}) translate(${-actor.anchor[0]} ${-actor.anchor[1]})`);
 }
 const art=document.querySelector('.field-art');
 const positionLabels=()=>{
  const scale=Math.min(art.clientWidth/width,art.clientHeight/height),left=(art.clientWidth-width*scale)/2,top=art.clientHeight-height*scale;
  for(const [role,actor] of Object.entries(actors)){
   const [x,y]=project(actor.x,actor.depth),tag=document.querySelector('.'+role+'-tag');
   tag.style.left=(left+(x+actor.label[0])*scale)+'px';tag.style.top=(top+(y+actor.label[1])*scale)+'px';
  }
 };
 new ResizeObserver(positionLabels).observe(art);positionLabels();
}
renderStage(stagePresentation);

const $=id=>document.getElementById(id),token=document.querySelector('meta[name="session-token"]').content;
const classNames={hitterPitch:'中央攻擊區',competitiveStrike:'可競爭好球區',edgeStrike:'好球帶邊角',chasePitch:'帶外追打區',clearBall:'明顯帶外'},typeNames={fastball:'速球',slider:'滑球',changeup:'變速球',curveball:'曲球'},resultNames={ball:['BALL','壞球'],calledStrike:['STRIKE','看球好球'],swingingStrike:['STRIKE','揮棒落空'],foul:['FOUL','界外球'],foulTip:['FOUL TIP','擦棒被捕'],ballInPlay:['BALL IN PLAY','擊球進場']};
const isStrikeout=()=>state?.overview.paResult==='strikeout';
const isGroundout=pa=>pa?.resolutionMode==='nativeDetailedGroundout'||state?.overview.groundout?.kind==='groundout';
const terminalText=(result,pa=null)=>result==='single'?'一壘安打':result==='out'?(isGroundout(pa)?'滾地球出局':'飛球接殺出局'):result==='strikeout'?'三振出局':'四壞保送';
const groundoutText=(defense=state?.overview.groundout)=>defense?`${defense.fielder.name}（SS）處理滾地球，傳給 ${defense.receiver.name}（1B），打者在一壘出局。`:'';
const resultText=()=>terminalText(state?.overview.paResult);
const automaticCalling=()=>$('automatic-calling').checked;
const intentNames={challenge:'正面挑戰',expand:'拉開邊界'};
const zoneRows=['high','middle','low'],zoneColumns=['inside','middle','away'];
const zoneLabels={'high-inside':'高內角','high-middle':'高中央','high-away':'高外角','middle-inside':'中內角','middle-middle':'正中央','middle-away':'中外角','low-inside':'低內角','low-middle':'低中央','low-away':'低外角'};
// Display-only vocabulary mirrors Native encode/decodePitchLocation's fixed-RHB
// categorical whitelist. It does not infer physical coordinates or alter facts.
const locationSides={inner:'內角',middle:'中央',outer:'外角'},locationHeights={high:'高段',middle:'中段',low:'低段'};
const locationBands=['core','strike','edge','chase','ball'];
const legacyLocationTuples={'middle-middle':['middle','middle'],'outer-middle':['outer','middle'],'outer-low':['outer','low'],'outer-below':['outer','low'],'well-outside':['outer','middle']};
function locationText(location,frame=null){
 if(frame!=='fixedRHBReference')return '分類位置尚未取得';
 const parts=typeof location==='string'?location.split('-'):[],pair=legacyLocationTuples[location]||(parts.length===3&&locationBands.includes(parts[2])?[parts[0],parts[1]]:null);
 return pair&&Object.hasOwn(locationSides,pair[0])&&Object.hasOwn(locationHeights,pair[1])?`${locationSides[pair[0]]}／${locationHeights[pair[1]]}`:'分類位置尚未取得';
}
let selectedType=null,selectedZone=null,zoneDefaultInitialized=false;
// Continuation uses the same once-only Host command as the single-step button.
// Stop is cooperative: the in-flight official command must settle first.
const MAX_CONTINUOUS_COMMANDS=593;
let simulationRunning=false,stopRequested=false,continuationPending=null,simulationSteps=0;
let state=null,selected='challenge',working=false,pending=null,lastGroup=[],lastReceipt=null;const seen=new Set(),systemMotion=matchMedia('(prefers-reduced-motion: reduce)');$('reduced').checked=systemMotion.matches;systemMotion.addEventListener('change',e=>{$('reduced').checked=e.matches;});
const text=(id,value)=>$(id).textContent=String(value);
function notice(message,{error=false,label='操作狀態'}={}){text('status-label',label);text('status-message',message);document.querySelector('.status-panel').classList.toggle('error',error);}
function phase(value){document.body.dataset.phase=value;observationPhaseNote();}
async function rpc(method,body={}){let response;try{response=await fetch('/api/'+method,{method:'POST',headers:{'Content-Type':'application/json','X-Session-Token':token},body:JSON.stringify(body)});}catch{const e=Error('NETWORK_UNAVAILABLE');e.transport=true;throw e;}let data;try{data=await response.json();}catch{const e=Error('HOST_RESPONSE_UNAVAILABLE');e.transport=true;throw e;}if(!response.ok){const e=Error(data.error?.code||'HOST_FAILURE');e.transport=response.status>=500;e.status=response.status;throw e;}return data;}

// Only the last presented window may be read here. A submit response contains the
// next committed window, but it is not selected until the Director reveals it.
let observationWindow=null,observationSnapshot=null,observationRequest=0,observationLoading=false,observationError=false;
document.body.dataset.observationReady='false';
function observationPhaseNote(){
 const holding=['confirm','execute','hold'].includes(document.body.dataset.phase);
 text('observation-status',holding?'正在演出；此處保留前一個已揭露窗口。':observationLoading?'正在查閱此窗口的正式事實……':observationError?'此窗口資料尚未取得；可重新查閱。':observationSnapshot?'正式觀察事實；不提供打者策略的正誤判定。':'觀察資料尚未取得。');
}
const observationCount=value=>value&&Number.isInteger(value.balls)&&Number.isInteger(value.strikes)?`${value.balls}–${value.strikes}`:'未知';
const observationAction=value=>value==='take'?'未揮棒':value==='swing'?'出棒':'動作未知';
function observationElement(tag,content,className){const node=document.createElement(tag);if(content!==undefined)node.textContent=content;if(className)node.className=className;return node;}
function targetTuple(target){return zoneColumns.includes(target?.horizontal)&&zoneRows.includes(target?.vertical)?zoneLabels[`${target.vertical}-${target.horizontal}`]:'方向尚未取得';}
function targetCallingText(calling){
 const c=calling?.version==='professional-target-causality/0.1'?calling:null,r=c?.requested,a=c?.accepted,e=c?.executed,o=c?.outcome;
 return {
  requested:r?`要求方向：${zoneLabels[r.targetZone]||'格位尚未取得'}（${r.stance==='R'?'右打者相對方向':'打席方向尚未取得'}）`:'要求方向：未指定／紀錄尚未提供',
  accepted:a?`接納方向：${targetTuple(a.targetIntent)} · ${classNames[a.acceptedPitchClass]||'分類尚未取得'}`:'接納方向：尚未取得',
  executed:e?`實投分類：${locationText(e.location,e.referenceFrame)} · ${classNames[e.locationClass]||'分類尚未取得'}`:'實投分類：尚未取得',
  outcome:o?`球數 ${observationCount(o.countBefore)} → ${observationCount(o.countAfter)}`:'球數變化尚未取得'
 };
}
function renderObservation(){
 historyOverlay.render(observationSnapshot,state);
 historyOverlay.lock(working||director.active||!!pending||!state||observationLoading);
 const dto=observationSnapshot,history=$('observation-history');history.replaceChildren();
 // Keep the reader button focusable while a read is in flight. Disabling the
 // focused button would move focus to body and expose the global pitch hotkeys.
 $('observation-refresh').disabled=!observationWindow;
 $('observation-refresh').setAttribute('aria-busy',String(observationLoading));
 if(!dto){
  text('observation-count',observationLoading?'查閱中':'尚未取得');
  text('observation-watermark',observationWindow?`資料窗口已指定；截至事件 #${observationWindow.throughEventSequence}。`:'尚無可查閱窗口。');
  text('observation-situation','局勢尚未取得。');text('observation-participants','投捕打身分尚未取得。');text('observation-last-pitch','尚無上一球紀錄。');
  $('observation-empty').hidden=false;text('observation-empty',observationLoading?'正在取得已揭露紀錄……':'本窗口的投球紀錄尚未取得。');
  text('observation-unavailable','策略推論未提供；其他情報尚未取得。');observationPhaseNote();renderDecisionHierarchy();return;
 }
 const pitches=dto.pitches,s=dto.situation,w=dto.window;
 text('observation-count',`${pitches.length} 球`);
 text('observation-watermark',`截至正式事件 #${w.throughEventSequence} · ${w.status==='PA_COMPLETED'?'本打席已完成':'此決策窗口'} · 捕手可見`);
 text('observation-situation',`${s.inning}局${s.half} · 球數 ${observationCount(s.count)} · ${s.outs} 出局 · 比分 ${s.scores.away} : ${s.scores.home} · ${s.runners.map((occupied,i)=>`${i+1}壘${occupied?'有人':'空壘'}`).join('／')}`);
 text('observation-participants',[['pitcher','投手'],['catcher','捕手'],['batter','打者']].map(([role,label])=>`${label}：${dto.participants[role]?.name||'姓名尚未取得'}`).join('　'));
 const last=pitches.at(-1);
 text('observation-last-pitch',last?`上一球（第 ${last.pitchNumber} 球）：${typeNames[last.actualPitch?.pitchType]||'球種未知'}，${observationAction(last.batterAction)}，${resultNames[last.pitchResult]?.[1]||'結果未知'}。球數 ${observationCount(last.countBefore)} → ${observationCount(last.countAfter)}。${dto.paOutcome?.defenseKind==='groundout'?groundoutText(dto.paOutcome.defense):dto.paOutcome?.result==='out'?'本打席飛球接殺出局。':dto.paOutcome?.result==='strikeout'?'本打席三振出局。':dto.paOutcome?.result==='walk'?'本打席四壞保送。':dto.paOutcome?.result==='single'?'本打席一壘安打；沿用原生分類，未提供實際守備處理。':''}`:'本打席尚未投球；尚無上一球可回顧。');
 for(const pitch of pitches){
  const row=observationElement('tr');row.dataset.eventId=pitch.eventId;row.dataset.eventSequence=String(pitch.eventSequence);
  const countCell=observationElement('td',`第 ${pitch.pitchNumber} 球`);countCell.append(observationElement('small',`${observationCount(pitch.countBefore)} → ${observationCount(pitch.countAfter)}`));
  const actual=pitch.actualPitch,velocity=Number.isFinite(actual?.velocity)?`${actual.velocity} mph`:'球速未知';
  const pitchCell=observationElement('td',`${typeNames[actual?.pitchType]||'球種未知'} · ${velocity}`);
  pitchCell.append(observationElement('small',`分類位置：${locationText(actual?.location,'fixedRHBReference')}`),observationElement('small',classNames[actual?.pitchClass]||'分類未知'));
  if(pitch.typeCalling)pitchCell.append(observationElement('small',`要求 ${typeNames[pitch.typeCalling.requestedPitchType]||'未知'} → 接納 ${typeNames[pitch.typeCalling.acceptedPitchType]||'尚未取得'} → 實投 ${typeNames[pitch.typeCalling.executedPitchType]||'尚未取得'}`));
  const targetCall=targetCallingText(pitch.targetCalling);
  for(const field of ['requested','accepted','executed'])pitchCell.append(observationElement('small',targetCall[field],'observation-target-'+field));
  const outcomeCell=observationElement('td',`${observationAction(pitch.batterAction)} · ${resultNames[pitch.pitchResult]?.[1]||'結果未知'}`);
  if(pitch.targetCalling)outcomeCell.append(observationElement('small',targetCall.outcome,'observation-target-outcome'));
  const source=observationElement('details',undefined,'observation-source');source.append(observationElement('summary',`正式事件 #${pitch.eventSequence} · 來源`));
  source.append(observationElement('code',pitch.source?.eventId||pitch.eventId),observationElement('code',`Match：${pitch.matchId}`),observationElement('code',`PA：${pitch.paId}`),observationElement('code',`投球窗口：${pitch.pitchWindowId}`),observationElement('code',`紀錄：${pitch.source?.record||'尚未取得'} · 捕手可見，自事件 #${pitch.visibility?.availableAfterSequence??'未知'}`),observationElement('code',JSON.stringify({actualPitch:pitch.actualPitch,typeCalling:pitch.typeCalling,targetCalling:pitch.targetCalling})));
  outcomeCell.append(source);row.append(countCell,pitchCell,outcomeCell);history.append(row);
 }
 $('observation-empty').hidden=pitches.length>0;text('observation-empty','本打席尚無已揭露投球紀錄。');
 const missingNames={knownBatterCharacteristics:'已知打者特性',scouting:'球探資料',detailedMovementCues:'細緻動作線索'};
 const unavailable=dto.unavailable.map(field=>missingNames[field]||field).join('、');
 text('observation-unavailable',`未驗證推論：未提供。${unavailable?`尚未取得：${unavailable}。`:''}單次出棒或未揮棒不等於打者意圖真值。`);
 observationPhaseNote();renderDecisionHierarchy();
}
async function refreshObservation(){
 if(!observationWindow)return;
 const id=observationWindow.id,request=++observationRequest;observationLoading=true;observationError=false;document.body.dataset.observationReady='false';renderObservation();
 try{
  const dto=await rpc('getObservation',{windowId:id});
  if(request!==observationRequest||observationWindow?.id!==id)return;
  if(dto.window?.id!==id||!Array.isArray(dto.pitches))throw Error('OBSERVATION_WINDOW_MISMATCH');
  observationSnapshot=dto;document.body.dataset.observationThroughSequence=String(dto.window.throughEventSequence);document.body.dataset.observationReady='true';
 }catch{
  if(request!==observationRequest||observationWindow?.id!==id)return;
  observationError=true;
 }finally{
  if(request===observationRequest&&observationWindow?.id===id){observationLoading=false;renderObservation();}
 }
}
async function activateObservationWindow(window){
 if(!window||typeof window.id!=='string'){
  ++observationRequest;observationWindow=null;observationSnapshot=null;observationLoading=false;observationError=true;document.body.dataset.observationReady='false';delete document.body.dataset.observationWindow;delete document.body.dataset.observationThroughSequence;renderObservation();return;
 }
 if(observationWindow?.id===window.id&&observationSnapshot)return;
 ++observationRequest;observationWindow={...window};observationSnapshot=null;document.body.dataset.observationWindow=window.id;delete document.body.dataset.observationThroughSequence;
 await refreshObservation();
}
const layers=createLayerManager({onOpen:name=>{if(name==='wrist'&&!observationLoading)void refreshObservation();}});
$('observation-refresh').addEventListener('click',()=>{if(!observationLoading)void refreshObservation();});

function availableTypes(){const r=state?.repertoire;return ['professional-available-pitch-types/0.1','professional-segment-repertoire-admission/1.0'].includes(r?.version)&&r.productionEligible===false&&r.matchId===state?.view.matchId&&r.pitcher.actorId===state.overview.actors.pitcher.actorId&&r.pitcher.personId===state.overview.actors.pitcher.personId&&Array.isArray(r.availablePitchTypes)?r.availablePitchTypes.filter(t=>['fastball','slider'].includes(t)):[];}
function renderTypes(){const types=availableTypes();if(!types.includes(selectedType))selectedType=types[0]||null;const locked=working||director.active||!!pending||!state?.view.livePA;for(const type of ['fastball','slider']){const b=$('type-'+type);b.disabled=locked||!types.includes(type);b.setAttribute('aria-pressed',String(selectedType===type));}text('pitch-type-value',selectedType?typeNames[selectedType]:'尚未取得');text('repertoire-status',types.length?'可用球種來自當前投手的正式清單':'正式 Repertoire 尚未取得');}
function chooseType(type){if(historyOverlay.open||working||director.active||pending||!state?.view.livePA||!availableTypes().includes(type))return;selectedType=type;renderTypes();renderDecisionHierarchy();}
for(const type of ['fastball','slider'])$('type-'+type).addEventListener('click',()=>chooseType(type));
// This screen convention is explicitly right-handed-batter relative: left is
// inside, right is away. It is not recovered Native geometry or actor placement.
function targetContext(){
 const r=state?.targetOptions,d=state?.decision,actors=state?.overview?.actors;
 const nonempty=value=>typeof value==='string'&&value.length>0;
 if(!state?.view.livePA||r?.version!=='professional-available-target-zones/0.1'||r.matchId!==state.view.matchId||!actors||!d)return null;
 if(!['pitcher','catcher','batter'].every(role=>nonempty(r[role]?.actorId)&&nonempty(r[role]?.personId)&&r[role].actorId===actors[role]?.actorId&&r[role].personId===actors[role]?.personId))return null;
 if(r.batter.bats!=='R'||r.screen?.bats!=='R'||JSON.stringify(r.screen.rows)!==JSON.stringify(zoneRows)||JSON.stringify(r.screen.columns)!==JSON.stringify(zoneColumns))return null;
 if(r.precision!=='NATIVE_CATEGORICAL_HV_CLASS_BAND_ONLY'||r.bandPolicy!=='NATIVE_CLASS_DERIVED_NOT_GUARANTEED_STRIKE')return null;
 if(!nonempty(r.source?.contractRef)||r.source.revision!==1||!nonempty(r.source.contractDigest))return null;
 const opening=state.events?.events?.find(e=>e.type==='detailedPAOpened'&&e.paId===r.window?.paId&&e.matchId===r.matchId);
 // Target DTO 0.1 retains its PA-local sequence; the decision DTO carries the
 // full-match sequence. Translate using this committed PA's actual opening.
 const globalTargetSequence=opening?.sequence+r.window?.eventSequence;
 if(r.window?.status!=='OPEN'||!nonempty(r.window.paId)||!nonempty(r.window.pitchWindowId)||!Number.isInteger(r.window.eventSequence)||r.window.paId!==d.paId||r.window.pitchWindowId!==d.pitchWindowId||globalTargetSequence!==d.eventSequence)return null;
 if(!Array.isArray(r.availableZones))return null;
 const ids=new Set();
 for(const zone of r.availableZones){
  if(!zone||!zoneRows.includes(zone.vertical)||!zoneColumns.includes(zone.horizontal)||zone.id!==`${zone.vertical}-${zone.horizontal}`||ids.has(zone.id)||typeof zone.enabled!=='boolean'||!nonempty(zone.label))return null;
  ids.add(zone.id);
 }
 return r;
}
function availableZones(){return targetContext()?.availableZones.filter(zone=>zone.enabled)||[];}
function renderZones(){
 const source=targetContext(),zones=availableZones(),ids=zones.map(zone=>zone.id);
 if(!zoneDefaultInitialized&&source){zoneDefaultInitialized=true;if(ids.includes('middle-middle'))selectedZone='middle-middle';}
 const current=zones.find(zone=>zone.id===selectedZone),locked=working||director.active||!!pending||!state?.view.livePA;
 const tabZone=current?.id||ids[0];
 for(const button of document.querySelectorAll('[data-target-zone]')){
  const zone=zones.find(zone=>zone.id===button.dataset.targetZone),chosen=!!zone&&zone.id===selectedZone;
  button.disabled=locked||!zone;button.tabIndex=!button.disabled&&zone.id===tabZone?0:-1;
  button.setAttribute('aria-pressed',String(chosen));button.querySelector('.zone-marker').textContent=chosen?'✓':'';
  button.setAttribute('aria-label',`${zoneLabels[button.dataset.targetZone]}，右打者相對分類方向${chosen?'，已選擇':''}${zone?'':'，來源不支援'}`);
 }
 document.body.dataset.targetReady=String(!!current);document.body.dataset.selectedTargetZone=current?.id||'';
 text('target-zone-value',current?zoneLabels[current.id]:'目標未知／未選擇');
 text('target-zone-status',source?'右打者相對方向；人物位置不是座標依據' :state&&!state.view.livePA?'本打席已完成；無可用目標':'正式目標來源尚未取得或不適用');
 text('target-zone-caption',source?'右打者方向：左內角｜右外角':'目標來源未取得／不適用');
}
function chooseZone(id,{focus=false}={}){
 if(historyOverlay.open||working||director.active||pending||!state?.view.livePA||!availableZones().some(zone=>zone.id===id))return;
 selectedZone=id;renderZones();controls();if(focus)$('zone-'+id).focus();
}
for(const button of document.querySelectorAll('[data-target-zone]'))button.addEventListener('click',()=>chooseZone(button.dataset.targetZone));
$('target-zone-grid').addEventListener('keydown',e=>{
 const button=e.target.closest('[data-target-zone]');if(!button)return;
 if(e.key==='Enter'){e.preventDefault();e.stopPropagation();chooseZone(button.dataset.targetZone);return;}
 const delta={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];if(!delta)return;
 e.preventDefault();e.stopPropagation();
 if(working||director.active||pending||!state?.view.livePA)return;
 const [vertical,horizontal]=button.dataset.targetZone.split('-'),ids=new Set(availableZones().map(zone=>zone.id));
 let row=zoneRows.indexOf(vertical)+delta[0],column=zoneColumns.indexOf(horizontal)+delta[1];
 while(row>=0&&row<3&&column>=0&&column<3){const id=`${zoneRows[row]}-${zoneColumns[column]}`;if(ids.has(id)){chooseZone(id,{focus:true});return;}row+=delta[0];column+=delta[1];}
});
function select(intent,{focus=false}={}){if(historyOverlay.open||working||director.active||pending||!state?.view.livePA)return;selected=intent;for(const id of ['challenge','expand'])$(id).setAttribute('aria-pressed',String(id===intent));text('intent-hint',intent==='challenge'?'主動攻擊可競爭的好球區；投手仍可能偏離目標。':'使用邊角或帶外位置誘使追打；投手仍可能偏離目標。');if(focus)$(intent).focus();renderDecisionHierarchy();}
function controls(){historyOverlay.render(observationSnapshot,state);renderTypes();renderZones();$('automatic-calling').disabled=working||director.active||!!pending||!state?.view.livePA;if(automaticCalling()){for(const b of document.querySelectorAll('[data-live-type],[data-target-zone]'))b.disabled=true;text('pitch-type-value','投手自選');text('target-zone-value','投手自選');}const closed=!!state&&!state.view.livePA,locked=working||director.active||!!pending||!state;$('continue-match').disabled=locked||!state?.flow?.canContinue||historyOverlay.open;for(const id of ['challenge','expand','confirm'])$(id).disabled=locked||closed;$('confirm').disabled=locked||closed||!availableTypes().includes(selectedType)||!availableZones().some(zone=>zone.id===selectedZone);$('save').disabled=locked;$('load').disabled=locked||!state?.saveAvailable;$('replay').disabled=working||director.active||!lastGroup.length;$('skip').hidden=!director.active;$('retry').hidden=!pending;$('reconnect').hidden=working||(!pending&&document.body.dataset.connection!=='error');document.body.dataset.ready=String(!!state&&!locked);text('confirm-label',closed?'本打席已完成':working?'正在投球／結算':'送出配球');historyOverlay.lock(locked||observationLoading);continuationControls();renderDecisionHierarchy();}
function render(){if(!state)return;const v=state.view,o=state.overview;document.body.dataset.paResult=o.paResult||'';document.body.dataset.closed=String(!v.livePA);document.body.dataset.connection='connected';text('connection-state','本機已同步');text('inning',`${v.inning}局${v.half}`);text('match-status',matchStatus(state));text('away-name',o.clubs.away);text('home-name',o.clubs.home);text('away-score',v.scores.away);text('home-score',v.scores.home);text('balls',v.count.balls??'\u2014');text('strikes',v.count.strikes??'\u2014');text('outs',v.outs);for(let i=1;i<=3;i++){$('base'+i).classList.toggle('occupied',o.runners[i-1]);$('base'+i).setAttribute('aria-label',`${['一','二','三'][i-1]}壘${o.runners[i-1]?'有人':'無人'}`);}for(const role of ['pitcher','catcher','batter'])text(role+'-name',o.actors[role].name);document.querySelector('.batter-tag span').textContent=batterLabel(state.flow);document.querySelector('.catcher-tag span').textContent=catcherLabel(state);
 const count=state.events.events.filter(e=>e.type==='pitchCountResolved').length;text('pitch-count',pitchCountLabel(count,state.flow));text('window-label',v.livePA?`第 ${count+1} 球`:'PA COMPLETE');text('decision-title',v.livePA?'這一球，怎麼配？':'這個打席，結束了。');$('complete').hidden=v.livePA;document.querySelector('.intent-menu').hidden=!v.livePA;document.querySelector('.decision-intro').hidden=!v.livePA;$('intent-hint').hidden=!v.livePA;document.querySelector('.key-help').hidden=!v.livePA;
 const f=state.flow;$('flow-panel').hidden=v.livePA;text('settled-result',resultText()+'\u3002');text('flow-status',flowText(f));$('continue-match').hidden=!f?.canContinue;$('continue-match').textContent=flowButtonLabel(f);$('continue-match').disabled=working||director.active||!!pending||historyOverlay.open;
 const s=o.statistics;$('complete').querySelector('h2').textContent=resultText()+' · 本打席完成';$('complete').querySelector('p').textContent=flowText(f);let k=$('complete').querySelector('.strikeout-stat-row');if(!k){k=document.createElement('div');k.className='strikeout-stat-row';$('complete').append(k);}k.textContent=state.overview.paResult==='single'?'打者 PA '+s.batter.PA+' ／ AB '+s.batter.AB+' ／ H '+s.batter.H+' · 投手 BF '+s.pitcher.BF+' · 已記出局 '+s.pitcher.outsRecorded:state.overview.paResult==='out'?(o.groundout?'打者 H '+s.batter.H+' ／ SO '+s.batter.SO+' · 投手出局 '+s.pitcher.outsRecorded+' · SS '+o.groundout.fielder.name+' A '+o.groundout.fielder.A+' ／ E '+o.groundout.fielder.E+' · 1B '+o.groundout.receiver.name+' PO '+o.groundout.receiver.PO+' ／ E '+o.groundout.receiver.E:'打者 H '+s.batter.H+' ／ SO '+s.batter.SO+' · 投手 BF '+s.pitcher.BF+' ／ 出局 '+s.pitcher.outsRecorded+' · '+o.defense.position+' '+o.defense.name+' PO '+o.defense.PO+' ／ A '+o.defense.A+' ／ E '+o.defense.E):isStrikeout()?'打者 SO '+s.batter.SO+' ／ 投手 SO '+s.pitcher.SO+' · 已記出局 '+s.pitcher.outsRecorded:'';
 renderInningContext(state);for(const [id,value]of Object.entries({'stat-pa':s.batter.PA,'stat-bb':s.batter.BB,'stat-ab':s.batter.AB,'stat-bf':s.pitcher.BF,'stat-pbb':s.pitcher.BB}))text(id,value);controls();}
function feedback(pitch,pa){
 const pitchNumber=pitch?state.events.events.filter(e=>e.type==='pitchCountResolved'&&e.paId===pitch.paId).findIndex(e=>e.eventId===pitch.eventId)+1:null;
 text('review-summary',pitch?`第 ${pitchNumber} 球 · ${typeNames[pitch.actualPitch?.pitchType]||'球種未知'} · ${resultNames[pitch.pitchResult]?.[1]||'結果未知'} · 球數 ${pitch.countAfter.balls}–${pitch.countAfter.strikes}${pa?.paResult==='out'&&isGroundout(pa)?' · '+groundoutText():''}`:'本打席尚未投球。');
 if(!pitch){for(const id of ['feedback-intent','feedback-accepted','feedback-execution','feedback-outcome','feedback-target-requested','feedback-target-accepted','feedback-target-executed','feedback-target-outcome'])text(id,'尚未投球');text('public-detail','尚無已提交投球。');renderDecisionHierarchy();return;}
 const tc=pitch.typeCalling,a=pitch.acceptedTacticalDecision,p=pitch.actualPitch;
 text('feedback-intent',`${typeNames[tc?.requested?.pitchType]||'球種交給投手'} · ${intentNames[pitch.catcherIntent]||'戰術尚未取得'}`);
 text('feedback-accepted',`${typeNames[tc?.accepted?.pitchType]||'球種由投手生成'} · ${a?(a.accepted?'已接納':'已調整'):'接納情況尚未取得'}`);
 text('feedback-execution',p?`${typeNames[p.pitchType]||'球種未知'} · ${Number.isFinite(p.velocity)?p.velocity+' mph':'球速未知'}`:'實投尚未取得');
 const targetCall=pitch.targetCalling?targetCallingText(pitch.targetCalling):{requested:'方向交給投手，未要求固定九格',accepted:a?'接納分類：'+(classNames[a.acceptedPitchClass]||'分類尚未取得'):'接納資料尚未取得',executed:p?'實投分類：'+(classNames[p.pitchClass]||'分類尚未取得'):'實投尚未取得',outcome:pitch.countBefore&&pitch.countAfter?'球數：'+pitch.countBefore.balls+'–'+pitch.countBefore.strikes+' → '+pitch.countAfter.balls+'–'+pitch.countAfter.strikes:'球數尚未取得'};for(const field of ['requested','accepted','executed','outcome'])text('feedback-target-'+field,targetCall[field]);
 const action=pitch.batterAction==='swing'?'出棒':pitch.batterAction==='take'?'未揮棒':'動作未知';text('feedback-outcome',pa? action+' · '+terminalText(pa.paResult,pa)+(isGroundout(pa)?' · '+groundoutText():''):action+' · '+(resultNames[pitch.pitchResult]?.[1]||'判定未知'));text('public-detail',JSON.stringify({receipt:lastReceipt,events:lastGroup},null,2));renderDecisionHierarchy();
}
function groupFrom(events){const pitch=[...events].reverse().find(e=>e.type==='pitchCountResolved');return pitch?events.filter(e=>e.pitchWindowId===pitch.pitchWindowId&&['pitchCountResolved','plateAppearance','defensivePlay','flyBallCatchResolution'].includes(e.type)):[];}
function observe(){
 if(!state)return;
 const live=state?.view.livePA,pitch=lastGroup.find(e=>e.type==='pitchCountResolved');
 phase(live?'observe':'settled');
 if(!live){const scene=flowScene(state);text('scene-kicker',scene.kicker);text('scene-title',scene.title);text('scene-copy',scene.copy);}else if(pitch){
  const n=state.events.events.filter(e=>e.type==='pitchCountResolved').length;
  text('scene-kicker',`第 ${n} 球已記錄 / 下一個決定`);
  text('scene-title',`${resultNames[pitch.pitchResult]?.[1]||'結果尚未取得'}。`);
  text('scene-copy',`${pitch.batterAction==='swing'?'打者出棒':pitch.batterAction==='take'?'打者未揮棒':'正式投球結果'}；球數 ${pitch.countBefore.balls}–${pitch.countBefore.strikes} 至 ${pitch.countAfter.balls}–${pitch.countAfter.strikes}。選擇下一球的配球意圖。`);
 }else{text('scene-kicker','觀察 / 第一個決定');text('scene-title','每一球，先看清楚。');text('scene-copy','選擇你的配球意圖，結果交給投手與打者。');}
 controls();
}
const historyOverlay=createPitchHistoryOverlay({onToggle:()=>controls()});
const director=new PresentationDirector({reduced:()=>$('reduced').checked,onPhase:(p,pitch,pa)=>{phase(p);text('scene-kicker',p==='execute'?'執行 / PITCH':p==='hold'?'一瞬 / HOLD':pa?'打席完成':'正式結果');text('scene-title',p==='execute'?'意圖，交給投手。':p==='hold'?(pitch.batterAction==='take'?'打者沒有出棒。':pitch.batterAction==='swing'?'打者出棒。':'等待正式判定。'):pa?(terminalText(pa.paResult,pa)+'。'):'這一球已經記錄。');text('scene-copy',p==='execute'?'投手實際執行不保證符合配球意圖。':p==='hold'?'等待這一球的判定。':pa?(pa.paResult==='out'?(isGroundout(pa)?groundoutText():'原正式守備與記錄已完成，飛球接殺出局。'):pa.paResult==='strikeout'?'原接捕與正式記錄已完成，三振出局。':'打者獲得一壘，打席正式完成。'):'球數已由 Native Runtime 更新。');controls();},onReveal:(pitch,pa)=>{void activateObservationWindow(state.observationWindow);render();feedback(pitch,pa);const label=pa?(pa.paResult==='single'?['SINGLE','一壘安打']:pa.paResult==='out'?(isGroundout(pa)?['GROUND OUT','滾地球出局']:['FLY OUT','飛球接殺出局']):pa.paResult==='strikeout'?['STRIKEOUT','三振出局']:['BASE ON BALLS','四壞保送']):resultNames[pitch.pitchResult]||['PITCH',pitch.pitchResult];text('result-en',label[0]);text('result-zh',label[1]);text('result-count',`${pitch.countAfter.balls} BALLS · ${pitch.countAfter.strikes} STRIKES`);for(const e of lastGroup)seen.add(e.eventId);},onEnd:()=>{observe();controls();}});
async function sync({message='已取得本機 Host 的正式狀態。'}={}){working=true;controls();try{state=await rpc('getView');seen.clear();for(const e of state.events.events)seen.add(e.eventId);lastGroup=groupFrom(state.events.events);lastReceipt=null;render();feedback(lastGroup[0],lastGroup.find(e=>e.type==='plateAppearance'));await activateObservationWindow(state.observationWindow);observe();notice(message);document.body.dataset.connection='connected';}catch(e){fail(e);}finally{working=false;controls();}}
function fail(e){observe();document.body.dataset.connection='error';text('connection-state','需要重新同步');const unsupported=e.message==='DETAILED_TERMINAL_SETTLEMENT_NOT_ADMITTED';if(state?.view.livePA){text('scene-kicker',unsupported?'原型支援範圍':'等待恢復');text('scene-title',unsupported?'本球未提交，打席已停止。':'配球等待恢復。');text('scene-copy',unsupported?'已保留合法投球前綴與未提交的自然結果；本打席已停止。':'重新連線後，重試相同請求或同步正式狀態。');}notice(unsupported?'這個自然結果尚無合法終結或守備結算。已保留合法前綴與阻擋證據；可保存目前進度。':e.transport?'連線中斷。請重試相同配球；已成功的請求會回原紀錄，不會多投一球。':e.status===403?'本機連線憑證已變更，請重新整理頁面。':'操作未完成，正式狀態會保持安全。請重新同步後再試。',{error:true,label:unsupported?'原型支援範圍':'連線／操作未完成'});controls();}
async function submit({retry=false}={}){if(historyOverlay.open||working||director.active||(!retry&&!state?.view.livePA))return;if(!retry&&pending)return;if(!retry&&(!availableTypes().includes(selectedType)||!availableZones().some(zone=>zone.id===selectedZone)))return;if(!retry)pending=Object.freeze({requestId:crypto.randomUUID(),viewToken:state.decision.viewToken,catcherIntent:selected,requestedPitchType:automaticCalling()?null:selectedType,requestedTargetZone:automaticCalling()?null:selectedZone});if(!pending)return;working=true;phase('confirm');text('scene-kicker','確認 / YOUR CALL');text('scene-title',pending.catcherIntent==='expand'?'拉開邊界。':'正面挑戰。');text('scene-copy','正在投球／結算，請等待正式結果。');notice('正在投球／結算……',{label:'處理中'});controls();await new Promise(requestAnimationFrame);
 try{const response=await rpc('submitCatcherIntent',pending);pending=null;state=response;lastReceipt=response.receipt;lastGroup=response.events.events.filter(e=>response.receipt.eventIds.includes(e.eventId));working=false;notice(response.replayed?'已取回原請求的正式紀錄。':'配球與投球已正式提交。');if(lastGroup.every(e=>seen.has(e.eventId))){render();feedback(lastGroup[0],lastGroup.find(e=>e.type==='plateAppearance'));await activateObservationWindow(state.observationWindow);observe();}else await director.play(lastGroup,{groundoutReady:response.view.livePA===false&&response.flow?.handedOff===true&&response.flow.canContinue===true&&!response.flow.canReturnAutomatic&&response.archives?.length===1});}
 catch(e){if(!e.transport)pending=null;fail(e);if(!e.transport){try{state=await rpc('getView');render();}catch{}}}
 finally{working=false;controls();}}
async function saveLoad(method){if(working||director.active||pending||simulationRunning||continuationPending)return;working=true;director.cancel();controls();try{state=await rpc(method);if(method==='load'){$('review').open=false;layers.close();}seen.clear();for(const e of state.events.events)seen.add(e.eventId);lastGroup=groupFrom(state.events.events);lastReceipt=null;render();feedback(lastGroup[0],lastGroup.find(e=>e.type==='plateAppearance'));await activateObservationWindow(state.observationWindow);observe();const n=state.events.events.filter(e=>e.type==='pitchCountResolved').length;notice(`${method==='save'?'已儲存':'已載入'}固定 TEST ONLY 存檔：${n} 球，${state.view.count.balls??"\u2014"}–${state.view.count.strikes??"\u2014"}${state.view.livePA?'。':'，打席已完成。'}`,{label:method==='save'?'保存完成':'恢復完成'});}
 catch(e){fail(e);}finally{working=false;controls();}}
$('challenge').addEventListener('click',()=>select('challenge'));$('expand').addEventListener('click',()=>select('expand'));$('confirm').addEventListener('click',()=>submit());$('retry').addEventListener('click',()=>submit({retry:true}));$('save').addEventListener('click',()=>saveLoad('save'));$('load').addEventListener('click',()=>saveLoad('load'));$('skip').addEventListener('click',()=>director.skip());$('reconnect').addEventListener('click',()=>sync());$('replay').addEventListener('click',()=>{if(!working&&!director.active&&lastGroup.length)director.play(lastGroup,{replay:true});});
const isActivationKey=e=>e.key==='Enter'||e.key===' ';
const isSubmitButton=node=>node===$('confirm')||node===$('retry');
const keyboardSubmitBlocked=()=>historyOverlay.open||!!document.querySelector('dialog[open]')||$('review').open;
// Cancel repeated browser button activation in capture phase. Merely returning
// from a bubbling shortcut handler would still allow native Enter clicks.
document.addEventListener('keydown',e=>{
 if(!isActivationKey(e))return;
 if(e.repeat||isSubmitButton(e.target)&&(keyboardSubmitBlocked()||e.altKey||e.ctrlKey||e.metaKey)){
  e.preventDefault();e.stopImmediatePropagation();
 }
},true);
document.addEventListener('keyup',e=>{
 if(isActivationKey(e)&&isSubmitButton(e.target)&&keyboardSubmitBlocked()){
  e.preventDefault();e.stopImmediatePropagation();
 }
},true);
// Native focused-button Enter/Space remains the sole keyboard submission path.
// Mouse confirmation keeps the existing single-submit and idempotency guards.
for(const button of [$('confirm'),$('retry')])button.addEventListener('click',e=>{
 if(e.detail===0&&(document.activeElement!==button||keyboardSubmitBlocked())){
  e.preventDefault();e.stopImmediatePropagation();
 }
},true);
$('review').addEventListener('toggle',()=>{
 document.querySelector('.review-hint').textContent=$('review').open?'收合 −':'展開 ＋';renderDecisionHierarchy();
});
document.addEventListener('keydown',e=>{
 if(e.repeat||e.defaultPrevented||document.querySelector('dialog[open]'))return;
 if(e.key==='Escape'&&$('review').open){e.preventDefault();$('review').open=false;$('review').querySelector('summary').focus();return;}
 if(e.key==='Escape'&&director.active){e.preventDefault();director.skip();return;}
 if($('review').open||e.target!==$('stage')||e.altKey||e.ctrlKey||e.metaKey)return;
 if(['3','4'].includes(e.key)){e.preventDefault();chooseType(e.key==='3'?'fastball':'slider');return;}
 if(['1','2','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();select(e.key==='1'||e.key==='ArrowUp'?'challenge':'expand');}
 // Stage and BODY Enter deliberately do nothing. Tab to 送出配球 to submit.
});
const automaticControls=document.createElement('div');automaticControls.className='simulation-controls';
for(const [id,label] of [['simulate-game','模擬至下一次操作'],['stop-simulation','停止模擬'],['retry-continuation','重試相同比賽步驟']]){const button=document.createElement('button');button.id=id;button.type='button';button.textContent=label;automaticControls.append(button);}
const simulationStatus=document.createElement('span');simulationStatus.id='simulation-status';simulationStatus.setAttribute('role','status');automaticControls.append(simulationStatus);$('flow-panel').append(automaticControls);
function continuationControls(){renderSegmentControls();
 if(!$('simulate-game'))return;
 const unavailable=working||director.active||!!pending||!state||historyOverlay.open;
 $('simulate-game').hidden=!!state?.view.livePA||!!state?.flow?.completed||!!state?.flow?.canReturnAutomatic;
 $('simulate-game').classList.add('next-decision-primary');$('continue-match').textContent=state?.flow?.outs===3?'前進至換邊':'單打席前進';
 $('simulate-game').disabled=unavailable||simulationRunning||!!continuationPending||!state?.flow?.canContinue;
 $('stop-simulation').hidden=!simulationRunning;$('stop-simulation').disabled=stopRequested;
 $('retry-continuation').hidden=!continuationPending||working;$('retry-continuation').disabled=working||simulationRunning;
 $('reconnect').disabled=working||simulationRunning||!!continuationPending;
 if(simulationRunning||continuationPending){for(const id of ['continue-match','save','load','reconnect','replay','confirm','challenge','expand','automatic-calling'])$(id).disabled=true;document.body.dataset.ready='false';historyOverlay.lock(true);}
 document.body.dataset.simulation=state?.flow?.completed?'complete':simulationRunning?stopRequested?'stopping':'running':continuationPending?'awaiting-retry':'stopped';
 simulationStatus.textContent=state?.flow?.completed?'正式完賽':simulationRunning?(stopRequested?'正在完成目前步驟後停止……':'正在逐打席模擬 · 本次 '+simulationSteps+' 步'):continuationPending?'此步驟回應尚未確認；請重試相同請求。':'已停止 · 可在正式邊界保存';
}
async function continueOne({retry=false}={}){
 if(historyOverlay.open||working||director.active||pending||state?.view.livePA||(!retry&&!state?.flow?.token))return false;
 if(!retry&&continuationPending)return false;
 if(!continuationPending)continuationPending=Object.freeze({requestId:crypto.randomUUID(),flowToken:state.flow.token});
 working=true;if(!simulationRunning)controls();
 try{state=await rpc('continueMatch',continuationPending);continuationPending=null;simulationSteps++;if(simulationRunning)renderAutomaticSummary();else{render();observe();notice(state.flow?.completed?'正式比賽已完成，賽果已寫入。':'原 Match Flow 已完成下一個合法比賽步驟。');}return true;}
 catch(e){if(!e.transport)continuationPending=null;stopRequested=true;fail(e);if(e.transport)notice('目前步驟的回應尚未確認。重試相同請求會取回原正式紀錄。',{error:true,label:'等待確認'});return false;}
 finally{working=false;if(!simulationRunning)controls();}
}
function renderAutomaticSummary(){
 text('pitch-count',pitchCountLabel(state.events.events.filter(e=>e.type==='pitchCountResolved').length,state.flow));
 const f=state.flow,o=state.overview;document.body.dataset.connection='connected';text('connection-state','本機已同步');text('inning',f.inning+'局'+f.half);text('match-status',matchStatus(state));text('away-score',f.scores.away);text('home-score',f.scores.home);text('balls','—');text('strikes','—');text('outs',f.outs);for(let i=1;i<=3;i++){$('base'+i).classList.toggle('occupied',o.runners[i-1]);$('base'+i).setAttribute('aria-label', ['一','二','三'][i-1]+'壘'+(o.runners[i-1]?'有人':'無人'));}for(const role of ['pitcher','catcher','batter'])text(role+'-name',o.actors[role].name);text('flow-status',flowText(f));text('simulation-status','正在模擬 · 已完成 '+simulationSteps+' 個正式步驟 · '+f.inning+'局'+f.half+' · '+f.outs+' 出局');renderInningContext(state);renderDecisionHierarchy();
}
async function simulateGame(){
 if(simulationRunning||working||pending||continuationPending||historyOverlay.open||state?.view.livePA||!state?.flow?.canContinue)return;
 simulationRunning=true;stopRequested=false;simulationSteps=0;controls();
 try{while(!stopRequested&&simulationSteps<MAX_CONTINUOUS_COMMANDS&&state?.flow?.canContinue&&!state?.flow?.completed&&!state?.view.livePA){if(!await continueOne())break;if(state?.reentry?.available){stopRequested=true;notice('下一個守備打席可接管配球，也可選擇繼續自動模擬。');break;}await new Promise(requestAnimationFrame);}}
 finally{simulationRunning=false;render();observe();controls();if(!continuationPending&&!state?.flow?.completed)notice(simulationSteps===MAX_CONTINUOUS_COMMANDS?'已達連續模擬安全上限；保留正式進度，可保存。':state?.flow?.canContinue?'連續模擬已停止；目前正式進度可保存。':flowText(state?.flow));}
}

const takeover=document.createElement('button');takeover.id='takeover-calling';takeover.type='button';takeover.textContent='接管配球';
const returnAutomatic=document.createElement('button');returnAutomatic.id='return-automatic';returnAutomatic.type='button';returnAutomatic.textContent='模擬至下一次操作';returnAutomatic.classList.add('next-decision-primary');
const segmentStatus=document.createElement('span');segmentStatus.id='segment-mode-status';segmentStatus.setAttribute('role','status');
const segmentArchive=document.createElement('details');segmentArchive.id='segment-archive';const archiveTitle=document.createElement('summary');archiveTitle.textContent='已保留的詳細打席紀錄';segmentArchive.append(archiveTitle);const archiveRows=document.createElement('div');segmentArchive.append(archiveRows);$('flow-panel').before(segmentStatus,takeover,returnAutomatic,segmentArchive);
let segmentPending=null;
function renderSegmentControls(){
 if(!state||!document.getElementById('takeover-calling'))return;const locked=working||director.active||!!pending||simulationRunning||!!continuationPending||historyOverlay.open;
 takeover.hidden=!state.reentry?.available;takeover.disabled=locked;returnAutomatic.hidden=!state.flow?.canReturnAutomatic;returnAutomatic.disabled=locked;
 if(state.reentry?.available)$('continue-match').textContent='單打席前進';
 document.body.dataset.matchMode=state.view.livePA?'detailed':state.flow?.canReturnAutomatic?'detail-settled':state.flow?.completed?'complete':'automatic';
 segmentStatus.textContent=state.flow?.completed?'正式完賽':state.view.livePA?'詳細配球進行中':state.flow?.canReturnAutomatic?'詳細打席已完成':state.reentry?.available?'自動模式 · 可合法接管下一個守備打席':'自動模擬模式';
 if(state.reentry?.status==='SOURCE_BLOCKED'){segmentStatus.textContent='詳細打席已保留 · 自然結果尚未具備合法結算來源';for(const id of ['confirm','challenge','expand','automatic-calling'])$(id).disabled=true;for(const b of document.querySelectorAll('[data-live-type],[data-target-zone]'))b.disabled=true;}
 archiveRows.replaceChildren();for(const [index,a]of (state.archives||[]).entries()){const row=document.createElement('p');row.textContent='詳細打席 '+(index+1)+' · '+a.inning+'局'+a.half+' · '+a.pitches.length+' 球'+(a.result?' · '+a.result:'');archiveRows.append(row);for(const p of a.pitches){const line=document.createElement('small');line.style.display='block';line.textContent='第 '+p.number+' 球 · '+(typeNames[p.type]||p.type)+' · '+p.location+' · '+p.result+' · '+p.count.balls+'–'+p.count.strikes;archiveRows.append(line);}}
 segmentArchive.hidden=!(state.archives?.length>1);
}
async function submitSegment(method){if(working||pending||simulationRunning||historyOverlay.open)return;const windowToken=method==='beginDetailedSegment'?state.reentry?.token:state.returnToken;if(!windowToken)return;segmentPending??={method,body:{requestId:crypto.randomUUID(),windowToken}};if(segmentPending.method!==method)return;working=true;controls();try{state=await rpc(method,segmentPending.body);segmentPending=null;lastGroup=groupFrom(state.events.events);lastReceipt=null;await activateObservationWindow(state.observationWindow);render();observe();notice(method==='beginDetailedSegment'?'已接管這個正式打席，請選擇配球。':'已交還原自動比賽流程。');return true;}catch(error){if(!error.transport)segmentPending=null;fail(error);return false;}finally{working=false;controls();}}
takeover.addEventListener('click',()=>submitSegment('beginDetailedSegment'));returnAutomatic.addEventListener('click',async()=>{if(await submitSegment('returnDetailedSegment')&&state?.flow?.canContinue)await simulateGame();});

$('simulate-game').addEventListener('click',()=>simulateGame());
$('stop-simulation').addEventListener('click',()=>{stopRequested=true;controls();});
$('retry-continuation').addEventListener('click',()=>continueOne({retry:true}));
$('continue-match').addEventListener('click',()=>{if(!simulationRunning)void continueOne();});
// View-only selectors. No RPC, saved state, capabilities, RNG or result resolver.
let hierarchyKey=null,recentKey=null;
function uiText(id,value){const n=$(id),s=String(value);if(n&&n.textContent!==s)n.textContent=s;}
function renderDecisionHierarchy(){
 commentary.render(state,{busy:working||simulationRunning,unconfirmed:!!continuationPending&&!working});
 const begin=performance.now(),f=state?.flow,v=state?.view,blocked=state?.reentry?.status==='SOURCE_BLOCKED',completed=!!f?.completed;
 const mode=blocked?'詳細結果受阻':completed?'正式完賽':simulationRunning?(stopRequested?'即將停止':'正在自動模擬'):state?.reentry?.available?'可接管配球':v?.livePA?'詳細配球':f?.canReturnAutomatic?'詳細打席完成':'自動模擬 · 已停止';
 uiText('ui-mode',state?mode:'正在同步');
 uiText('ui-situation',!state?'正式局面尚未取得':v.livePA?'你方守備 · 逐球配球':f?.playerTeamAtBat?'你方進攻 · 按正式打席推進':'你方守備 · 正式比賽流程');
 const next=blocked?'本球未提交；可保存合法進度':completed?'可儲存比賽，或展開完整紀錄':state?.reentry?.available?'主要操作：接管配球':v?.livePA?'主要操作：選擇球種、方向與意圖後送出':f?.canReturnAutomatic?'主要操作：模擬至下一次操作':'主要操作：模擬至下一次操作';uiText('ui-next',state?next:'請等待正式狀態');
 const r=state?.targetOptions,b=state?.overview?.actors?.batter,d=state?.decision;
 const stance=r?.version==='professional-available-target-zones/0.1'&&r.matchId===v?.matchId&&r.batter?.actorId===b?.actorId&&r.batter?.personId===b?.personId&&r.window?.paId===d?.paId&&r.batter.bats==='R'&&r.screen?.bats==='R'&&!!r.source?.contractDigest;
 uiText('ui-batter-side',stance?'打擊側：右打 · 正式 Target 資料':'打擊側：未知／未取得當前打者的合法資料');uiText('ui-pitcher-knowledge','投手慣用手：未知 · 未提供正式顯示資料');
 const dto=observationSnapshot,valid=dto?.window?.id===state?.observationWindow?.id&&dto?.window?.paId===d?.paId&&dto?.participants?.batter?.actorId===b?.actorId&&Array.isArray(dto?.pitches);
 const pitches=valid?dto.pitches:[],facts=pitches.slice(-3).map(p=>`第${p.pitchNumber}球：${observationAction(p.batterAction)}／${resultNames[p.pitchResult]?.[1]||'判定未知'}`);
 uiText('ui-observations',!v?.livePA&&f?.handedOff?'目前按正式打席推進，不產生壓縮 PA 的逐球觀察。':observationLoading?'正在取得此正式窗口的已揭露事實。':facts.length?facts.join('　'):'本打席尚無已揭露投球；不推定打者策略。');
 uiText('ui-draft',!state?'配球選擇尚未取得':!v.livePA?'本打席已結束，請使用下方正式流程操作':`尚未送出：${automaticCalling()?'球種／方向交給投手':(typeNames[selectedType]||'球種未選')+' · '+(zoneLabels[selectedZone]||'方向未選')} · ${intentNames[selected]||'意圖未選'}`);
 const operation=blocked?'已停止：本球未提交':completed?'正式比賽已完成':simulationRunning?(stopRequested?'停止要求已收到，等待目前命令完成':'正在自動模擬 · 已完成 '+simulationSteps+' 個正式步驟'):working&&pending?'正在投球／結算 · 等待正式結果':working?'正在處理正式操作':director.active?'正式結果已回傳 · 正在演出':continuationPending?'此步驟回應未確認，請重試相同請求':pending?'此投球回應未確認，請重試相同請求':state?.reentry?.available?'已到合法接管點':$('review').open?'完整紀錄開啟中':'已就緒';
 const note=blocked?'合法投球前綴與未提交證據已保留；不改以自動打席重算。':simulationRunning?(stopRequested?'停止只在正式提交邊界生效。':'局數、比分只在正式命令完成後更新；沒有估算百分比。'):working?'處理期間不能重複送出；不預先顯示結果。':$('review').open?'Esc 關閉紀錄，再將焦點移至送出按鈕。':v?.livePA?'Target 是分類方向；要求不保證等於接納或實投。':'自動流程沒有逐球細節；可查看正式比賽與詳細打席紀錄。';
 uiText('ui-operation',operation);uiText('ui-operation-note',note);document.body.dataset.uiBusy=String(working||simulationRunning||director.active);document.body.dataset.uiMode=mode;
 const resultContext=document.querySelector('.latest-result header>span');if(resultContext)resultContext.textContent=f?.handedOff&&f.automaticPA>0?'前一段詳細紀錄 · 自動打席沒有逐球資料':'上一球 · 已提交';
 const outcome=$('feedback-outcome')?.textContent||'尚未投球';uiText('ui-latest-title',completed?`正式賽果 ${f.scores.away} : ${f.scores.home}`:outcome==='尚未投球'?'本打席尚未投球':outcome);
 const key=valid?dto.window.id+':'+pitches.map(p=>p.eventId).join('|'):'none';
 if(key!==recentKey){recentKey=key;const host=$('ui-recent-pitches');host.replaceChildren();for(const p of pitches.slice(-3,-1)){const row=document.createElement('p'),tc=p.typeCalling;row.dataset.eventId=p.eventId;row.append(observationElement('strong',`第 ${p.pitchNumber} 球 · 已提交`));row.append(observationElement('span',`要求 ${typeNames[tc?.requestedPitchType]||'投手自選'} → 接納 ${typeNames[tc?.acceptedPitchType]||'未取得'} → 實投 ${typeNames[p.actualPitch?.pitchType]||'未知'} · ${resultNames[p.pitchResult]?.[1]||'判定未知'}`));if(p.targetCalling){const t=targetCallingText(p.targetCalling);row.append(observationElement('small',`${t.requested} → ${t.accepted} → ${t.executed}`));}host.append(row);}}
 const art=$('stage'),destination=$(completed?'final-stage-host':'art-stage-host');if(art&&art.parentElement!==destination)destination.append(art);$('final-stage-host').hidden=!completed;
 // Stable text updates only; the main render does not rebuild control nodes.
 const metrics=window.__decisionUIRender??={calls:0,totalMs:0,maxMs:0};const ms=performance.now()-begin;metrics.calls++;metrics.totalMs+=ms;metrics.maxMs=Math.max(metrics.maxMs,ms);
}

await sync();

$('automatic-calling').addEventListener('change',()=>{controls();notice(automaticCalling()?'球種與方向交給原投手配球；戰術意圖照常提交。':'使用目前選定的合法球種與方向。');});
