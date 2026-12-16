async(page)=>{
 const root='E:/meng/baseball_life_sim_semirefactor/.worktrees/bhp-integrated-match-alpha-v0-1/docs/game-design/behind-home-plate/integrated-match-alpha-v0-1/evidence/';
 await page.goto('http://127.0.0.1:4301/');await page.evaluate(()=>localStorage.removeItem('bhp-alpha-prototype-rehearsal/0.1'));await page.reload();
 await page.waitForFunction(()=>document.body.dataset.ready==='true'&&document.getElementById('pregame').open,null,{timeout:120000});
 const read=()=>page.evaluate(async()=>{const r=await fetch('/rpc',{method:'POST',headers:{'Content-Type':'application/json','X-Session-Token':document.querySelector('meta[name=session-token]').content},body:JSON.stringify({method:'view'})});return(await r.json()).data;});
 const before=await read();if(before.alpha.started||before.alpha.saveAvailable||before.journal.notes.length||before.observation.pitches.length||before.pregame.catcher.name!=='林衡')throw Error('CREATOR_PROFILE_MUST_BE_FRESH');
 await page.locator('#rehearsal-open').click();await page.locator('#obey').click();await page.keyboard.press('Escape');if(!await page.locator('#pregame').isVisible())throw Error('REHEARSAL_MUST_RETURN_TO_PREGAME');
 const after=await read();if(before.report.recordDigest!==after.report.recordDigest||after.alpha.started)throw Error('REHEARSAL_MUST_NOT_START_MATCH');
 for(const[width,height]of[[1280,720],[1920,1080]]){await page.setViewportSize({width,height});await page.screenshot({path:root+'creator-pregame-'+height+'.png',scale:'css'});}
 await page.evaluate(()=>localStorage.removeItem('bhp-alpha-prototype-rehearsal/0.1'));await page.reload();await page.waitForFunction(()=>document.body.dataset.ready==='true'&&document.getElementById('pregame').open);
 return{status:'PASS',freshCreatorProfile:true,saveAvailable:false,firstPitchUnsubmitted:true,privateJournalEmpty:true,protagonist:'林衡',prototypeObeyBranchOperable:true,escapeReturnsToOriginalPregame:true,recordUnchangedByRehearsal:true,qaRehearsalKeyCleared:true,viewports:[[1280,720],[1920,1080]],origin:'http://127.0.0.1:4301/'};
}
