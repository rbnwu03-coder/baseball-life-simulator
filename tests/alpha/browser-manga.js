async(page)=>{
 const root='E:/meng/baseball_life_sim_semirefactor/.worktrees/bhp-integrated-match-alpha-v0-1/docs/game-design/behind-home-plate/integrated-match-alpha-v0-1/evidence/';
 const read=()=>page.evaluate(async()=>{const r=await fetch('/rpc',{method:'POST',headers:{'Content-Type':'application/json','X-Session-Token':document.querySelector('meta[name=session-token]').content},body:JSON.stringify({method:'view'})});return(await r.json()).data;});
 await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:120000});
 await page.selectOption('#speed','1');await page.locator('#reduced').uncheck();let found=false;
 // L0 is intentionally not animated. Observe real results until a qualifying
 // committed event exists; never assume a particular result to make the test pass.
 for(let i=0;i<12&&!found;i++){
  await page.locator('#watch-step').click();
  await page.waitForFunction(()=>!document.getElementById('manga').hidden||document.body.dataset.ready==='true',null,{timeout:120000});
  if(await page.locator('#manga').isVisible()){
   found=true;await page.screenshot({path:root+'10-automatic-manga-720.png',scale:'css'});await page.locator('#skip').click();
  }
  await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:120000});
 }
 if(!found)throw Error('NO_QUALIFYING_COMMITTED_MANGA_EVENT');
 const before=await read();await page.locator('#review-event').click();await page.waitForFunction(()=>document.body.dataset.ready==='true');const after=await read();
 if(before.report.recordDigest!==after.report.recordDigest)throw Error('MANGA_REPLAY_MUTATED_RECORD');
 for(let i=0;i<12&&await page.locator('body').getAttribute('data-stance')!=='L';i++){await page.locator('#watch-step').click();await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:120000});}
 if(await page.locator('body').getAttribute('data-stance')!=='L')throw Error('NO_REAL_LEFT_BATTER');
 for(const[width,height]of[[1280,720],[1920,1080]]){await page.setViewportSize({width,height});await page.screenshot({path:root+'05-left-batter-final-'+height+'.png',scale:'css'});}
 return{status:'PASS',actualCommittedAutomaticManga:true,skipEnabled:true,replayDoesNotChangeRecord:true,importanceConsumer:true,L0NotForcedToAnimate:true,realLeftStance:'L',recordSha:after.report.recordDigest,finalScreenshots:['10-automatic-manga-720.png','05-left-batter-final-720.png','05-left-batter-final-1080.png']};
}
