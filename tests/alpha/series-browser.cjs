'use strict';

const assert=require('node:assert/strict'),os=require('node:os'),path=require('node:path'),fs=require('node:fs/promises');
const {chromium}=require('playwright');
const {createServer}=require('../../alpha/server.cjs');
(async()=>{
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'bhp-series-browser-'));
  const out=process.argv[2]||directory;
  await fs.mkdir(out,{recursive:true});
  let app=await createServer({port:0,directory,seriesLanding:true,seriesSeed:11});
  let browser;const errors=[],halves=new Set(),commands=[];
  try{
    browser=await chromium.launch({channel:'chrome',headless:true});
    const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',async r=>{if(r.url().endsWith('/series-rpc')){const data=(await r.json()).data;if(data){if(data.stage==="match" && data.career.witnessed.length){const fact=data.career.witnessed[0];if(!encounters.some(e=>e.number===data.number))encounters.push({number:data.number,batter:data.batter.id,priorGame:fact.game,priorEvent:fact.event});}halves.add(data.inning+data.half);commands.push(r.request().postDataJSON().method);}}});
    const stage=key=>page.waitForSelector('body[data-stage="'+key+'"]');
    const click=id=>page.locator('#'+id).click();
    const frames=[];
    const cdp=await page.context().newCDPSession(page);
    cdp.on('Page.screencastFrame',async frame=>{
      frames.push({image:frame.data,time:frame.metadata.timestamp});
      await cdp.send('Page.screencastFrameAck',{sessionId:frame.sessionId});
    });
    await cdp.send('Page.startScreencast',{format:'jpeg',quality:55,maxWidth:800,maxHeight:450,everyNthFrame:4});
    const finals=[],timings=[],encounters=[];
    page.on('requestfinished',async req=>{
      if(req.url().endsWith('/series-rpc'))timings.push({command:req.postDataJSON().method,ms:req.timing().responseEnd});
    });
    const classic=await page.request.get(app.origin+'/classic');assert.equal(classic.status(),200);
    assert.ok((await classic.text()).includes('session-token'));await page.goto(app.origin);await stage('pregame');
    assert.equal(await page.locator('#lineup li').count(),9);
    await click('start');await stage('match');
    await click('wrist');assert.match(await page.locator('#drawer').innerText(),/無逐球紀錄/);await click('close');
    await page.locator('#type').selectOption('slider');await page.locator('#intent').selectOption('expand');
    await page.locator('[data-zone="low-away"]').click();await page.evaluate(()=>{
      window.pitchClock={};
      const now=()=>performance.now();
      document.querySelector('#pitch').addEventListener('click',()=>window.pitchClock.click=now(),{once:true,capture:true});
      const watch=new MutationObserver(()=>{
        const v=window.pitchClock;
        if(v.click && !v.feedback && document.querySelector('#notice').textContent.includes('等待'))v.feedback=now();
        if(v.click && !v.ruling && ['好球','壞球','揮空','界外','擊球進場'].includes(document.querySelector('#beat').textContent))v.ruling=now();
      });
      watch.observe(document.body,{subtree:true,childList:true});
    });await click('pitch');
    await page.waitForFunction(()=>document.querySelector('#ball').getAttribute('visibility')==='visible');
    await page.screenshot({path:path.join(out,'pitch.png')});
    await page.waitForSelector('#pitch:enabled');
    const pitchClock=await page.evaluate(()=>({...window.pitchClock,ready:performance.now()}));
    const receipt=await page.locator('#receipt').innerText();assert.match(receipt,/滑球/);
    await click('replay');await click('skip');await page.waitForSelector('#pitch:enabled');assert.equal(await page.locator('#receipt').innerText(),receipt);
    await click('save');await page.waitForSelector('#pitch:enabled');
    await click('auto');await page.waitForResponse(r=>r.url().endsWith('/series-rpc')&&r.request().postDataJSON().method==='autoPitch');
    await click('auto');await click('load');await page.waitForSelector('#pitch:enabled');assert.equal(await page.locator('#receipt').innerText(),receipt);
    await click('pitch');await page.waitForSelector('#pitch:enabled');
    await page.locator('#reduce').check();
    let steps=0;
    while(await page.locator('body').getAttribute('data-stage')==='match'){
      if(++steps>180)throw Error('browser match did not finish');
      if(await page.locator('#auto-pa').isEnabled())await click('auto-pa');
      await page.waitForTimeout(100);
    }
    await stage('postgame');await page.screenshot({path:path.join(out,'postgame.png')});
    await click('film');await stage('between');await click('next');await stage('pregame');
    await page.reload();await stage('pregame');assert.match(await page.locator('#game-number').innerText(),/2 場/);
    await click('start');await stage('match');await click('wrist');
    assert.match(await page.locator('#drawer').innerText(),/杜教練影片/);assert.equal(await page.locator('#drawer details').count(),9);
    await click('close');await click('archive');assert.match(await page.locator('#drawer').innerText(),/林衡完賽 1 場/);
    await click('close');await page.screenshot({path:path.join(out,'next-game.png')});
    await page.setViewportSize({width:1920,height:1080});
    for(const number of [2,3]){
      await page.locator('#reduce').check();
      let played=0;
      while(await page.locator('body').getAttribute('data-stage')==='match'){
        assert.ok(++played<200);
        if(await page.locator('#auto-pa').isEnabled())await click('auto-pa');
        await page.waitForTimeout(100);
      }
      await stage('postgame');finals.push(await page.locator('#final-title').innerText());
      await page.screenshot({path:path.join(out,'final-'+number+'.png')});
      await click(number===2?'meeting':'film');await stage('between');await click('next');await stage('pregame');
      if(number===2){await app.close();app=await createServer({port:0,directory,seriesLanding:true,seriesSeed:999});
        await page.goto(app.origin);await stage('pregame');await click('start');await stage('match');await click('wrist');
        assert.match(await page.locator('#drawer').innerText(),/江越賽後核對/);await click('close');}
    }
    assert.match(await page.locator('#game-number').innerText(),/4 場/);
    await cdp.send('Page.stopScreencast');
    // Self-contained time-stamped screen recording, using actual compositor frames.
    await fs.writeFile(path.join(out,'three-games.html'),'<meta charset=utf-8><title>三場試玩錄影</title><img width="800"><script>const frames='+JSON.stringify(frames)+';let i=0;function show(){document.images[0].src="data:image/jpeg;base64,"+frames[i].image;if(i+1<frames.length)setTimeout(show,1000*(frames[i+1].time-frames[i++].time))}show()</script>');
    await fs.writeFile(path.join(out,'timing.json'),JSON.stringify({finals,encounters,pitchClock,timings,frames:frames.length},null,2));
    assert.ok(encounters.some(e=>e.number===2));assert.ok(encounters.some(e=>e.number===3));
    assert.deepEqual(errors,[]);for(const half of ['7上','7下','8上','8下','9上','9下'])assert.ok(halves.has(half),'missing '+half);
    console.log(JSON.stringify({browser:browser.version(),seed:11,halves:[...halves],commands:commands.length,receipt,errors,nextGame:4,finals}));
  }finally{await browser?.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
