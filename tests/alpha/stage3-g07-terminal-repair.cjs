'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const {chromium}=require('playwright');
const {createServer}=require('../../alpha/server.cjs');

async function main(){
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'bhp-g07-repair-73-'));
  const evidence=path.join(__dirname,'../../docs/game-design/behind-home-plate/team-career-integration-closeout/evidence','terminal-repair-'+crypto.randomUUID());
  await fs.mkdir(evidence,{recursive:true});
  const report={runId:path.basename(evidence),seed:73,chrome:null,node:process.version,saveVersion:'bhp-exhibition-career/4',
    commands:[],manualPitches:0,substitution:null,coldRestart:false,firstGame:null,secondGame:null,thirdPregame:false,errors:[]};
  let app=await createServer({port:0,directory,seriesLanding:true,seriesSeed:73});
  let browser=await chromium.launch({channel:'chrome',headless:true});
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',e=>report.errors.push({type:'pageerror',message:e.message}));
  page.on('console',msg=>{  if(msg.type()==='error'&&!msg.text().includes('Failed to load resource: the server responded with a status of 404')) {
    report.errors.push({type:'console',text:msg.text()});
  }});
  page.on('response',async response=>{
    if(!response.url().endsWith('/series-rpc'))return;
    const request=response.request();
    let input=null;
    try{input=JSON.parse(request.postData()||'{}');}catch{}
    let body=null;
    try{body=await response.json();}catch{}
    report.commands.push({status:response.status(),method:input?.method||null,input,
      revision:input?.revision||null,error:body?.error||null,data:body?.data?{
        gameId:body.data.gameId,number:body.data.number,stage:body.data.stage,inning:body.data.inning,
        half:body.data.half,outs:body.data.outs,runners:body.data.runners,scores:body.data.scores,
        pitcher:body.data.pitcher?.id||null,checkpoint:body.data.checkpoint||false,
        ending:body.data.ending||null,lastPitch:body.data.lastPitch?{
          eventId:body.data.lastPitch.eventId,pitcherId:body.data.lastPitch.pitcherId,
          batterId:body.data.lastPitch.batterId,result:body.data.lastPitch.pitchResult}:null
      }:null});
  });
  async function rpcClick(id){
    await page.locator('#'+id).click();
    await page.waitForTimeout(100);
  }
  async function waitStage(stage){
    await page.waitForFunction(s=>document.body.dataset.stage===s,stage,{timeout:30000});
  }
  try{
    await page.goto(app.origin+'/series');
    await waitStage('pregame');
    await rpcClick('backup-catcher-action');
    await rpcClick('start');
    await waitStage('match');
    await page.locator('#type').selectOption('slider');
    await page.locator('#intent').selectOption('challenge');
    await page.locator('[data-zone="low-away"]').click();
    await rpcClick('pitch');
    await page.waitForFunction(()=>document.querySelector('#pitch')?.disabled===false,null,{timeout:30000});

    await rpcClick('auto-pa');
    await page.waitForFunction(()=>document.querySelector('#change-pitcher')?.disabled===false,null,{timeout:30000});
    await page.locator('#midgame-pitcher').selectOption('tides_reliever');
    await rpcClick('change-pitcher');
    await page.waitForFunction(()=>document.querySelector('#battery')?.textContent.includes('白川 誠'),null,{timeout:30000});
    report.substitution={previous:'pitcher',active:'tides_reliever'};

    await page.locator('#type').selectOption('fastball');
    await page.locator('#intent').selectOption('challenge');
    await page.locator('[data-zone="middle-middle"]').click();
    await rpcClick('pitch');
    await page.waitForFunction(()=>document.querySelector('#pitch')?.disabled===false,null,{timeout:30000});
    await rpcClick('save');
    await rpcClick('auto-pa');
    await rpcClick('load');
    await page.waitForFunction(()=>document.querySelector('#battery')?.textContent.includes('白川 誠'),null,{timeout:30000});

    await app.close();
    app=await createServer({port:0,directory,seriesLanding:true,seriesSeed:73});
    await page.goto(app.origin+'/series');
    await waitStage('match');
    await page.waitForFunction(()=>document.querySelector('#battery')?.textContent.includes('白川 誠'),null,{timeout:30000});
    report.coldRestart=true;
    await page.screenshot({path:path.join(evidence,'first-cold-restart-720.png')});

    for(let guard=0;guard<1200 && await page.locator('body').getAttribute('data-stage')==='match';guard++){
      await page.waitForTimeout(100);
      if(await page.locator('body').getAttribute('data-stage')==='postgame')break;
      if(await page.locator('#auto-pa').isEnabled())await rpcClick('auto-pa');
    }
    await waitStage('postgame');
    report.firstGame={stage:'postgame',score:await page.locator('#score').innerText(),inning:await page.locator('#inning').innerText()};
    await page.screenshot({path:path.join(evidence,'first-game-postgame-720.png')});
    await page.locator('#archive').click();
    await page.screenshot({path:path.join(evidence,'first-game-archive-720.png')});
    await page.locator('#close').click();
    await rpcClick('meeting');
    await waitStage('between');
    await rpcClick('next');
    await waitStage('pregame');
    await page.screenshot({path:path.join(evidence,'second-game-pregame-720.png')});

    await rpcClick('start');
    await waitStage('match');
    await page.waitForFunction(()=>document.querySelector('#inning')?.textContent==='7 局下',null,{timeout:30000});
    await page.locator('#type').selectOption('slider');
    await page.locator('#intent').selectOption('challenge');
    await page.locator('[data-zone="low-away"]').click();
    await rpcClick('pitch');
    await page.waitForFunction(()=>document.querySelector('#pitch')?.disabled===false,null,{timeout:30000});
    report.manualPitches=2;

    await page.screenshot({path:path.join(evidence,'second-game-manual-720.png')});
    for(let guard=0;guard<1200 && await page.locator('body').getAttribute('data-stage')==='match';guard++){
      await page.waitForTimeout(100);
      if(await page.locator('body').getAttribute('data-stage')==='postgame')break;
      if(await page.locator('#auto-pa').isEnabled())await rpcClick('auto-pa');
    }
    await waitStage('postgame');
    report.secondGame={stage:'postgame',score:await page.locator('#score').innerText(),inning:await page.locator('#inning').innerText()};
    await page.screenshot({path:path.join(evidence,'second-game-postgame-1080.png')});
    await rpcClick('film');
    await waitStage('between');
    await rpcClick('next');
    await waitStage('pregame');
    report.thirdPregame=true;
    await page.setViewportSize({width:1920,height:1080});
    await page.screenshot({path:path.join(evidence,'third-game-pregame-1080.png')});
    const classic=await page.request.get(app.origin+'/classic');
    assert.equal(classic.status(),200);
    report.chrome=browser.version();
    await fs.writeFile(path.join(evidence,'g07-rpc.json'),JSON.stringify(report,null,2));
    assert.equal(report.coldRestart,true);
    assert.equal(report.manualPitches,2);
    assert.equal(report.errors.length,0);
    assert.equal(report.commands.some(command=>command.status>=400||command.error),false);
  }finally{
    await browser.close();
    await app.close();
  }
  console.log(JSON.stringify(report,null,2));
}
main().catch(error=>{console.error(error);process.exit(1);});
