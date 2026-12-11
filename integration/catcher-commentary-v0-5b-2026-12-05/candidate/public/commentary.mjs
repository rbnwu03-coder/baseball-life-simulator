// A disposable view of the committed ledger. No commands, storage or simulation.
const results={productiveOut:'推進出局',single:'一壘安打',double:'二壘安打',triple:'三壘安打',homeRun:'全壘打',homerun:'全壘打',walk:'四壞保送',strikeout:'三振',out:'出局',groundout:'滾地球出局',flyout:'飛球出局',hitByPitch:'觸身球'};
const pitches={ballInPlay:'擊球進場',ball:'壞球',calledStrike:'好球（未揮棒）',swingingStrike:'揮空好球',foul:'界外球',inPlay:'進入場內'};
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const bases=r=>r.map((v,i)=>v?['一','二','三'][i]+'壘':null).filter(Boolean).join('、')||'壘上無人';
export function describe(row){
 if(row.type==='plateAppearance'){
  let text=(row.batter?.name||'打者姓名未提供')+' · '+(results[row.result]||'正式結果：'+(row.result||'未提供'));
  if(row.before&&row.after){text+='。出局 '+row.before.outs+' → '+row.after.outs+'；壘況 '+bases(row.before.runners)+' → '+bases(row.after.runners)+'。';const d=row.scoreDelta;if(d&&(d.home||d.away))text+=' 本打席得分：客隊 '+d.away+'、主隊 '+d.home+'。';text+=' 比分 '+row.after.scores.away+' : '+row.after.scores.home+'。';}
  else text+='。局面變化資料未提供。';
  return text;
 }
 if(row.type==='pitchCountResolved')return (row.batter?.name||'打者')+' · 正式第 '+(row.pitchNumber||'—')+' 球：'+(pitches[row.pitchResult]||row.pitchResult||'判定未提供')+(row.countAfter?' · '+row.countAfter.balls+' 壞 '+row.countAfter.strikes+' 好':'');
 return {halfInningEnd:'半局正式結束。',sideChange:'正式換邊，新半局開始。',walkOff:'正式再見結果。',gameEnd:'正式完賽。'}[row.type]||'正式事件';
}
export function createCommentary(){
 const css=node('link');css.rel='stylesheet';css.href='/commentary.css';document.head.append(css);
 const panel=node('section',undefined,'match-commentary');panel.id='match-commentary';panel.setAttribute('aria-labelledby','commentary-title');
 const head=node('header'),title=node('h2','比賽播報');title.id='commentary-title';head.append(node('span','LIVE / 正式比賽紀錄','commentary-eyebrow'),title);
 const status=node('p','','commentary-status');status.id='commentary-status';status.setAttribute('role','status');
 const scope=node('p','','commentary-scope'),history=node('div',undefined,'half-history');history.id='half-history';history.tabIndex=0;history.setAttribute('aria-label','按半局回顧正式事件');
 const live=node('span','','commentary-live');live.setAttribute('role','status');live.setAttribute('aria-live','polite');
 panel.append(head,status,history,scope,live);document.querySelector('.result-column').prepend(panel);
 let signature='',match=null,known=new Set(),groups=new Map(),rowNodes=new Map(),rowSignatures=new Map(),initialized=false;
 return {render(state,{busy=false,unconfirmed=false}={}){
  const dto=state?.commentary;document.body.dataset.commentaryPrimary=String(!!state&&!state.view.livePA&&!state.flow?.canReturnAutomatic);
  status.textContent=unconfirmed?'目前步驟回應未確認；僅保留先前已確認紀錄。':busy?'正在處理比賽步驟；等待正式結果。':state?.flow?.completed?'正式完賽 · 可按半局回顧':state?.view?.livePA?'詳細配球中 · 先前半局紀錄保留':state?.reentry?.available?'已到合法接管點 · 播報不會推進比賽':'正式進度已同步';
  scope.textContent=dto?.scope||'等待正式比賽紀錄。';
  if(!dto?.available){history.replaceChildren(node('p',dto?.scope||'尚無已提交事件。'));signature='';groups.clear();rowNodes.clear();rowSignatures.clear();known.clear();initialized=false;return;}
  const key=JSON.stringify(dto);if(key===signature)return;
  const wasNearBottom=history.scrollHeight-history.scrollTop-history.clientHeight<65;
  if(match!==dto.matchId){history.replaceChildren();groups.clear();rowNodes.clear();rowSignatures.clear();known.clear();initialized=false;match=dto.matchId;}
  const ids=new Set(dto.rows.map(r=>r.eventId)),halfIds=new Set(dto.halves.map(h=>h.key));
  for(const [id,n] of rowNodes)if(!ids.has(id)){n.remove();rowNodes.delete(id);rowSignatures.delete(id);}
  for(const [id,g] of groups)if(!halfIds.has(id)){g.root.remove();groups.delete(id);}
  if(!groups.size&&dto.halves.length)history.replaceChildren();
  for(const half of dto.halves){let g=groups.get(half.key);if(!g){const root=node('details',undefined,'half-archive'),summary=node('summary'),list=node('ol');root.dataset.halfKey=half.key;root.open=half.key===dto.currentHalf;root.append(summary,list);g={root,summary,list};groups.set(half.key,g);history.append(root);}
   g.summary.textContent=half.inning+' 局'+half.half+' · '+(half.closed?(half.closure==='gameEnd'?'正式完賽':'半局結束'):'進行中')+' · '+dto.rows.filter(r=>r.halfKey===half.key&&r.type==='plateAppearance').length+' 打席';g.root.dataset.closed=String(half.closed);
  }
  const added=[];for(const row of dto.rows){const rowKey=JSON.stringify(row);if(rowSignatures.get(row.eventId)===rowKey)continue;const old=rowNodes.get(row.eventId),li=node('li',undefined,'commentary-row '+row.kind);li.dataset.eventId=row.eventId;li.dataset.sequence=String(row.sequence);li.dataset.kind=row.kind;
   li.append(node('span',row.kind==='compressed-pa'?'正式打席':row.kind==='detailed-pa'?'詳細打席':row.kind==='detailed-pitch'?'詳細投球':'正式進度','commentary-kind'),node('p',describe(row)));
   const trace=node('details',undefined,'commentary-source');trace.append(node('summary','來源與資料範圍'),node('small',row.source.ledger+' / '+row.source.record+' · #'+row.sequence+' · '+row.eventId+(row.scope?' · '+row.scope:'')));li.append(trace);if(old)old.replaceWith(li);else groups.get(row.halfKey).list.append(li);rowNodes.set(row.eventId,li);rowSignatures.set(row.eventId,rowKey);if(!known.has(row.eventId))added.push(row);
  }
  if(!dto.rows.length&&!history.children.length)history.append(node('p','尚無已提交事件。'));
  live.textContent=initialized&&added.length?'新增 '+added.length+' 則正式事件。'+describe(added.at(-1)):'已從正式紀錄載入 '+dto.rows.length+' 則事件。';
  if(initialized&&added.length&&wasNearBottom){const g=groups.get(added.at(-1).halfKey);g.root.open=true;history.scrollTop=history.scrollHeight;}
  known=ids;initialized=true;signature=key;
 }};
}

