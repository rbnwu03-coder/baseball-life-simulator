const bats={L:'左打',R:'右打',S:'左右開弓'},throws={L:'左投',R:'右投'};
const outcomes={out:'出局',productiveOut:'推進出局',strikeout:'三振',walk:'四壞保送',single:'一壘安打',double:'二壘安打',triple:'三壘安打',homeRun:'全壘打'};
const types={fastball:'速球',slider:'滑球',changeup:'變速球',curveball:'曲球'},results={ball:'壞球',calledStrike:'看球好球',swingingStrike:'揮棒落空',foul:'界外球',foulTip:'擦棒被捕',ballInPlay:'擊球進場'};
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
export function createMatchup(){
 const css=el('link');css.rel='stylesheet';css.href='/matchup.css';document.head.append(css);
 const panel=el('section');panel.id='matchup-context';panel.setAttribute('aria-label','投打對戰資訊');
 panel.append(el('h2','投打對戰資訊 · Matchup Context'));const identity=el('p'),stats=el('p');stats.id='matchup-statistics';panel.append(identity,stats);
 const history=el('details'),hs=el('summary','本場先前打席（0）'),hr=el('div');history.id='matchup-history';history.append(hs,hr);
 const pitches=el('details'),ps=el('summary','當前打席逐球紀錄（0）'),pr=el('div');pitches.id='matchup-pitches';pitches.append(ps,pr);panel.append(history,pitches);
 document.querySelector('.result-column').prepend(panel);
 let key=null;
 return {render(state){
  const dto=state?.matchup,valid=dto?.available&&dto.matchId===state?.view?.matchId&&dto.batter?.actorId===state?.overview?.actors?.batter?.actorId&&dto.batter?.personId===state?.overview?.actors?.batter?.personId&&dto.pitcher?.actorId===state?.overview?.actors?.pitcher?.actorId&&dto.pitcher?.personId===state?.overview?.actors?.pitcher?.personId;
  const side=valid?bats[dto.batter.bats]:null,hand=valid?throws[dto.pitcher.throws]:null;
  document.getElementById('ui-batter-side').textContent='打擊側：'+(side||'未知／未取得當前打者資料');
  document.getElementById('ui-pitcher-knowledge').textContent='投手慣用手：'+(hand||'未知／未取得當前投手資料');
  const next=JSON.stringify(valid?dto:null);if(next===key)return;key=next;
  panel.dataset.personId=valid?dto.batter.personId:'';panel.dataset.paId=valid?dto.currentPA.paId||'':'';
  identity.textContent=valid?`${dto.pitcher.name||'姓名未知'}（${hand||'投手慣用手未知'}） → ${dto.batter.name||'姓名未知'}（${side||'打擊側未知'}）`:'投打資訊未知／尚未取得可靠正式來源';
  const s=valid?dto.statistics:null;stats.textContent=s?`本場：${s.AB??'未知'} 打數 ${s.H??'未知'} 安打 · ${s.PA??'未知'} 打席 · ${s.BB??'未知'} 保送 · ${s.SO??'未知'} 三振`:'本場打擊成績：未知';
  const rows=valid?dto.history:[];hs.textContent=`本場先前打席（${rows.length}）`;hr.replaceChildren();
  if(!rows.length)hr.append(el('p',valid?'本場尚無此打者先前的正式打席。':'歷史來源尚未取得。'));
  for(const row of rows){const n=el('p',`${row.inning}局${row.half} · ${outcomes[row.result]||'結果未知'}${row.kind==='compressed'?' · 壓縮打席，僅有結果':' · 詳細打席'}`);n.dataset.eventId=row.eventId;hr.append(n);}
  const balls=valid?dto.currentPA.pitches:[];ps.textContent=`當前打席逐球紀錄（${balls.length}）`;pr.replaceChildren();
  if(!balls.length)pr.append(el('p',!valid?'逐球來源尚未取得。':dto.currentPA.paId?'本打席尚無已提交投球。':'目前為自動流程；沒有當前詳細打席逐球紀錄。'));
  for(const p of balls){const n=el('p',`第 ${p.number??'未知'} 球 · ${types[p.type]||'球種未知'} · ${results[p.result]||'判定未知'} · ${p.count?.balls??'未知'}B／${p.count?.strikes??'未知'}S`);n.dataset.eventId=p.eventId;pr.append(n);}
 }};
}
