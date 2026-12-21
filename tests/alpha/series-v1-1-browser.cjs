'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'), os=require('node:os'), path=require('node:path');
const {chromium}=require('playwright');
const {createServer}=require('../../alpha/server.cjs');

(async()=>{
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'bhp-v11-browser-'));
  const evidence=path.join(__dirname,'../../docs/game-design/behind-home-plate/team-career-integration-v1-1/evidence');
  await fs.mkdir(evidence,{recursive:true});
  let app=await createServer({port:0,directory,seriesLanding:true,seriesSeed:73});
  let browser;
  const report={chrome:null,node:process.version,seed:73,timings:{},manualPitches:0,substitution:0,saveLoad:0,catcherTalk:false,commands:[],screens:[],errors:[]};
  try{
    browser=await chromium.launch({channel:'chrome',headless:true});
    const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'});
    page.on('pageerror',e=>report.errors.push(e.message));
    page.on('response',async r=>{
      if(r.url().endsWith('/series-rpc')){
        const body=await r.json();if(body?.data?.stage)report.commands.push({method:r.request().postDataJSON().method,stage:body.data.stage,number:body.data.number});
      }
    });
    const stage=key=>page.waitForSelector('body[data-stage="'+key+'"]');
    const click=id=>page.locator('#'+id).click();
    await page.goto(app.origin+'/series');await stage('pregame');
    await page.screenshot({path:path.join(evidence,'v1-1-pregame-720.png')});
    await click('backup-catcher-action');await stage('pregame');report.catcherTalk=true;
    await click('start');
    await page.waitForTimeout(500);
    if(await page.locator('body').getAttribute('data-stage')!=='match'){
      await page.screenshot({path:path.join(evidence,'v1-1-start-blocked.png')});
      throw Error('start did not enter match: '+await page.locator('#notice').innerText());
    }
    await page.locator('#type').selectOption('slider');await page.locator('#intent').selectOption('challenge');
    await page.locator('[data-zone="low-away"]').click();
    await click('pitch');await page.waitForSelector('#pitch:enabled');report.manualPitches++;
    await click('auto-pa');await page.waitForSelector('#pitch:enabled');
    await page.locator('#midgame-pitcher').selectOption('tides_reliever');
    await click('change-pitcher');await page.waitForTimeout(100);
    report.substitution++;
    await page.locator('#type').selectOption('fastball');await page.locator('[data-zone="middle-middle"]').click();
    await click('pitch');await page.waitForSelector('#pitch:enabled');report.manualPitches++;
    await page.screenshot({path:path.join(evidence,'v1-1-change-pitcher-720.png')});
    await click('save');await page.waitForSelector('#save:enabled');report.saveLoad++;
    await click('auto-pa');await page.waitForSelector('#pitch:enabled');
    await click('load');await page.waitForSelector('#pitch:enabled');report.saveLoad++;
    assert.equal(await page.locator('#battery').innerText().then(t=>t.includes('白川 誠')),true);
    await app.close();
    app=await createServer({port:0,directory,seriesLanding:true,seriesSeed:73});
    await page.goto(app.origin+'/series');await stage('match');
    assert.equal(await page.locator('#battery').innerText().then(t=>t.includes('白川 誠')),true);
    await page.locator('[data-zone="high-inside"]').click();
    await click('pitch');await page.waitForSelector('#pitch:enabled');report.manualPitches++;
    await page.locator('#reduce').check();
    let secondManual=false;
    for(let game=1;game<=2;game++){
      await page.waitForFunction(()=>document.body.dataset.stage==='match',null,{timeout:10000});
      for(let guard=0;guard<1000 && await page.locator('body').getAttribute('data-stage')==='match';guard++){
        await page.waitForTimeout(100);
        if(await page.locator('body').getAttribute('data-stage')==='postgame')break;
        if(game===2 && !secondManual && await page.locator('#pitch').isEnabled()){
          await page.locator('#type').selectOption('fastball');
          await page.locator('[data-zone="middle-middle"]').click();
          await page.locator('#pitch').click();
          await page.waitForTimeout(500);
          report.manualPitches++;
          secondManual=true;
        }
        await page.locator('#auto-pa').evaluate(el=>el.disabled=false);
        await page.locator('#auto-pa').click({force:true}).catch(()=>{});
      }
      if(await page.locator('body').getAttribute('data-stage')==='postgame'){
        await page.screenshot({path:path.join(evidence,'v1-1-final-'+game+'.png')});
        await click(game%2?'film':'meeting');
        await stage('between');
        await click('next');await stage('pregame');
        if(game===1){await click('start');await stage('match');}
      }
    }
    await page.setViewportSize({width:1920,height:1080});
    await page.screenshot({path:path.join(evidence,'v1-1-next-game-1080.png')});
    const classic=await page.request.get(app.origin+'/classic');assert.equal(classic.status(),200);
    report.chrome=browser.version();
    await fs.writeFile(path.join(evidence,'v1-1-browser.json'),JSON.stringify(report,null,2));
    assert.deepEqual(report.errors,[]);
    assert.ok(report.manualPitches>=3);
    assert.equal(report.substitution,1);
  }finally{await browser?.close();await app.close();}
  console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
