(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.HighSchoolTrainingChoice=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const VERSION='y1-training-choice-consequence-v0.1',EVENT='high_school_role',CODES=['y1-primary-basics','y1-bat-entry'];
 const copy=x=>JSON.parse(JSON.stringify(x)),freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
 const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
 function digest(x){let h=2166136261;for(const c of canonical(x)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return 'fnv1a32:'+(h>>>0).toString(16);}
 function create({choiceId,before,after,result,development}){
  if(!CODES.includes(choiceId)||result?.code!==choiceId||development?.sourceId!==EVENT||development?.playerChoice!==choiceId)throw Error('Invalid Y1 training source');
  const p={version:VERSION,eventId:EVENT,choiceId,source:'BaseballTrainingResolver + development-result-v1',policy:'uncalibrated-choice-allocation-v0.1',before:copy(before),after:copy(after),
   result:copy(result),development:copy(development),receiptId:EVENT+'|'+choiceId};return freeze({...p,digest:digest(p)});
 }
 function validate(r){if(r==null)return true;const {digest:d,...p}=r,target=r.choiceId==='y1-primary-basics'?'reaction':'batting';if(r.version!==VERSION||r.eventId!==EVENT||!CODES.includes(r.choiceId)||r.receiptId!==EVENT+'|'+r.choiceId||d!==digest(p)
  ||r.development?.sourceId!==EVENT||r.development?.playerChoice!==r.choiceId||r.development?.settlementId!==r.receiptId||r.development?.targetSkill!==target||r.result?.code!==r.choiceId||!r.before||!r.after
  ||r.development.skillBefore!==r.before.skills?.[target]||r.development.skillAfter!==r.after.skills?.[target]||r.development.progressBefore!==r.before.progress?.[target]||r.development.progressAfter!==r.after.progress?.[target]
  ||r.after.body?.fatigue!==r.result.after?.body?.fatigue)throw Error('Invalid Y1 training receipt');return true;}
 function captureEvidence(match){const r=match.trainingPreparation;if(!r)return null;validate(r);
  const moments=match.completedMoments||[],pitchHistoryFor=id=>moments.find(e=>e.pitchHistory?.some(p=>p.pitch?.paIdentity===id))?.pitchHistory||[];
  const p={version:VERSION,matchId:match.id,seed:match.simulationSeed,trainingReceiptId:r.receiptId,trainingDigest:r.digest,
   exposure:copy(match.gameExposureState?.actualUsage||null),recordId:match.gameRecord?.gameId||'',
   plateAppearances:(match.simulationLog||[]).filter(e=>e.type==='plateAppearance'&&e.batterId==='player').map(e=>({sequence:e.sequence,eventId:e.eventId||null,paIdentity:e.paIdentity||null,result:e.result,executionRefs:copy(e.executionRefs||null),pitchHistory:copy(e.pitchHistory||pitchHistoryFor(e.paIdentity))})),
   decisions:moments.map(e=>({id:e.id,domain:e.domain||'',decision:e.decision,decisionQuality:e.decisionQuality||null,executionQuality:e.executionQuality||null,outcome:e.outcome||e.result||'',executionRefs:copy(e.executionRefs||null),pitchHistory:copy(e.pitchHistory||[])})),
   pendingOfficialClassifications:copy(match.gameRecord?.officialScoring?.unresolved||[]),
   attribution:'observed-compatible-evidence-not-unique-training-causation'};
  return freeze({...p,digest:digest(p)});
 }
 function validateEvidence(e,r,id){if(!e)return true;validate(r);const {digest:d,...p}=e;if(!r||e.version!==VERSION||e.matchId!==id||e.trainingReceiptId!==r.receiptId||e.trainingDigest!==r.digest||d!==digest(p))throw Error('Invalid Y1 training evidence binding');return true;}
 function feedback(r,e){if(!r)return '訓練回音：這場沒有留下可確認的訓練筆記，先看實際任務，不補寫過去的練習。';validate(r);
  const primary=r.choiceId==='y1-primary-basics',d=r.development,skill=primary?'反應':'打擊',fatigue=r.after.body.fatigue-r.before.body.fatigue;
  const gain=d.skillCapReached&&d.skillBefore>=20?`${skill}已達當時上限，這次以維持動作為主，不再累積技術進度`:d.levelUps>0?`這次訓練結算時，${skill}由${d.skillBefore}提升到${d.skillAfter}，剩餘進度${d.progressAfter}/100`:`這次訓練結算時，${skill}累積${d.progressGained}點進度，留下${d.progressAfter}/100，這次尚未提升${skill}能力`;
  let evidence='目前留下的是訓練結算與能力輸入的筆記，還沒有本場實戰樣本';
  if(e){validateEvidence(e,r,e.matchId);const pa=e.plateAppearances.length,n=e.decisions.length;evidence=e.exposure?.appearanceType==='noAppearance'?'本場沒有輪到你上場，沒有新增個人判斷或執行樣本，不能說訓練無效':`正式記錄有${pa}個打席、${n}次個人判斷；要把判斷、執行與結果分開看，單球成敗不能歸因於這次訓練`;}
  if(e)evidence+='；後續熱身與實戰成長另計，不能全部歸功於這一次練習';
  if(e?.pendingOfficialClassifications?.length)evidence+=`；另有${e.pendingOfficialClassifications.length}筆正式分類尚待整理，不把未定內容當成訓練成效`;
  return `訓練回音｜這次練了什麼：${primary?'主守位的觀察與第一步反應':'打擊準備與球感'}。付出什麼：疲勞${fatigue>=0?'+':''}${fatigue}；${primary?'把時間留給反應，沒有同時累積打擊進度':'較高揮棒負荷，沒有同時累積反應進度'}。目前留下什麼證據：${gain}；${evidence}。下一次看什麼：${primary?'看清球路與第一步是否及時，觀察正確也仍可能執行失敗':'看可攻擊球的揮棒時機與接觸，打出好結果也不代表選球一定正確'}；依負荷準備，不保證先發或安打。`;
 }
 return Object.freeze({VERSION,EVENT,CODES,create,validate,captureEvidence,validateEvidence,feedback});
});
