import './preview-stage.mjs';
import {createLayerManager} from './shell.mjs';
// Fixed fictional UI examples only. No fetch, Native, token, persistence or RNG.
const $=id=>document.getElementById(id),text=(id,value)=>$(id).textContent=value;
const names={fastball:'速球',slider:'滑球',changeup:'變速球',curveball:'曲球'};
const layers=createLayerManager();let zone=5,intent='challenge';
const setZone=n=>{zone=n;for(const button of document.querySelectorAll('[data-zone]'))button.setAttribute('aria-pressed',String(Number(button.dataset.zone)===n));text('preview-target',`第 ${n} 格 · 示意`);};
for(const button of document.querySelectorAll('[data-zone]'))button.addEventListener('click',()=>setZone(Number(button.dataset.zone)));
$('preview-target').addEventListener('click',()=>setZone(zone%9+1));
for(const id of ['challenge','expand']){$(id).disabled=false;$(id).addEventListener('click',()=>{intent=id;for(const name of ['challenge','expand'])$(name).setAttribute('aria-pressed',String(name===id));});}
for(const button of document.querySelectorAll('[data-anomaly]'))button.addEventListener('click',()=>{const idea={'站位前移':'可能準備提早攻擊，仍待下一球觀察。','揮棒偏慢':'可能還未跟上節奏；單次反應不足以下結論。','場外情報':'有一則未驗證消息，先保留疑問。'}[button.dataset.anomaly];text('hypothesis-detail','私人假說（預覽）：'+idea);text('hypothesis-value',button.dataset.anomaly+' · 私人推論');});
for(const button of document.querySelectorAll('[data-advice]'))button.addEventListener('click',()=>{text('advice-feedback',`已選「${button.dataset.advice}」：僅本頁示意，不寫入 World 或正式筆記。`);if(button.dataset.advice==='記入預覽筆記')$('preview-note').value+='\n傳聞未驗證，來源不明。';});
for(const button of document.querySelectorAll('[data-response]'))button.addEventListener('click',()=>text('pitcher-feedback',`已選「${button.dataset.response}」：預覽敘事回應，未產生正式事件或扣除次數。`));
const values={'inning':'1局上','match-status':'主隊守備 · 手動接管示意','away-name':'海嶼潮汐','home-name':'山城隼','away-score':'0','home-score':'0','balls':'2','strikes':'1','outs':'0','pitcher-name':'範例投手','catcher-name':'你 · 範例捕手','batter-name':'範例打者','pitch-count':'虛構範例 · 已投 2 球','window-label':'第 3 球 · 示意','scene-kicker':'DESIGN PREVIEW / 第 1 畫面','scene-title':'下一球，怎麼配？','scene-copy':'觀察、形成假說，再選擇你的配球。所有資料均為介面示例。','review-summary':'範例：第 2 球，滑球界外 · 1–2','observation-count':'2 球 · 範例','observation-watermark':'虛構資料 · 無 Native event reference','observation-situation':'7局上 · 1–2 · 1 出局 · 一壘有人（示意）','observation-participants':'範例投手／範例捕手／範例打者','observation-last-pitch':'範例：上一球滑球，打者出棒，界外。','observation-unavailable':'本頁數據、分析與筆記都是設計範例。','feedback-intent':'範例要求：滑球／外角','feedback-accepted':'範例接納：滑球／外角','feedback-execution':'範例執行：滑球，略偏低','feedback-outcome':'範例結果：界外，球數 1–2'};
for(const [id,value]of Object.entries(values))text(id,value);
$('observation-empty').hidden=true;
for(const [count,pitch,result]of [['0–1 → 1–1','速球 · 範例','未揮棒／壞球'],['1–1 → 1–2','滑球 · 範例','出棒／界外']]){const row=document.createElement('tr');for(const value of [count,pitch,result]){const cell=document.createElement('td');cell.textContent=value;row.append(cell);}$('observation-history').append(row);}
$('base1').classList.add('occupied');$('confirm').disabled=false;
$('confirm').addEventListener('click',()=>text('status-message',`示意配球：${names[$('preview-type').value]}／第 ${zone} 格／${intent}。未呼叫 Native。`));
$('reduced').checked=matchMedia('(prefers-reduced-motion: reduce)').matches;$('reduced').dispatchEvent(new Event('change'));
document.body.dataset.ready='true';

for(const button of document.querySelectorAll('[data-type]'))button.addEventListener('click',()=>{$('preview-type').value=button.dataset.type;for(const b of document.querySelectorAll('[data-type]'))b.setAttribute('aria-pressed',String(b===button));});
$('apply-hypothesis').addEventListener('click',()=>{text('hypothesis-value',$('preview-note').value||'尚無私人推論');text('hypothesis-detail','已套用本頁私人假說；重新整理即清除，不存檔。');});
