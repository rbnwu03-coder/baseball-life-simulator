'use strict';
// node tests/alpha/rhythm-browser.cjs <project root> <evidence dir> <before|after|recovery|stopped|fixture>
const assert=require('node:assert/strict'), fs=require('node:fs/promises'), os=require('node:os'), path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]), out=path.resolve(process.argv[3]), mode=process.argv[4];
const {createServer}=require(path.join(root,'alpha/server.cjs'));
const {sha}=require(path.join(root,'alpha/session.cjs'));
const seen=async(p,id)=>p.locator('#'+id).isVisible();
const ready=p=>p.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
const waitPhase=(p,phase)=>p.waitForFunction(s=>document.body.dataset.phase===s,phase,{timeout:90000});
function snapshot(v,x){
  const native=x.inspect();
  return {event:v.events.throughSequence,events:v.events.events.map(e=>e.eventId),count:v.view.count,outs:v.view.outs,runners:v.overview.runners,score:v.view.scores,
    record:v.report.recordDigest,receipts:Object.fromEntries(Object.entries(native.detailedReceipts).map(([k,r])=>[k,sha(r)]))};
}
async function main(){
  await fs.mkdir(out,{recursive:true});
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'bhp-ui-'));
  const app=await createServer({port:0,directory,seed:2});
  let browser;
  const report={mode,node:process.version,seed:2,timings:[],screens:[],errors:[],commands:[]};
  try{
    browser=await chromium.launch({channel:'chrome',headless:true});report.chrome=browser.version();
    const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'});
    page.on('pageerror',e=>report.errors.push(e.message));
    page.on('request',r=>{
      if(r.url()===app.origin+'/rpc'){
        const q=r.postDataJSON();
        report.commands.push({method:q.method,id:q.id,input:q.input});
      }
    });
    await page.addInitScript(()=>{
      let id=0;
      Object.defineProperty(crypto,'randomUUID',{value:()=> '00000000-0000-4000-8000-'+String(++id).padStart(12,'0')});
      window.pitchTimes=[];
      document.addEventListener('click',e=>{
        if(!e.target.closest('#pitch'))return;
        const t={click:performance.now()};window.pitchTimes.push(t);
        function sample(){
          const now=performance.now(),phase=document.body.dataset.phase,beat=document.body.dataset.beat;
          if(!t.feedback && (phase==='waiting'||phase==='execution'))t.feedback=now;
          if(!t.result && (beat==='call'||(t.reply && document.querySelector('#manga-title')?.textContent.match(/好球|壞球|界外|安打|出局|三振|落空/))))t.result=now;
          if(t.reply && document.body.dataset.ready==='true'){t.ready=now;t.result??=now;return;}
          requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      },true);
      const fetchOriginal=window.fetch;
      window.fetch=async(...args)=>{
        const q=args[1]?.body && JSON.parse(args[1].body);
        const t=q?.method==='submitCatcherIntent' && window.pitchTimes.at(-1);
        if(t)t.send=performance.now();
        const res=await fetchOriginal(...args);
        if(t){const json=res.json.bind(res);res.json=async()=>{const dto=await json();t.reply=performance.now();return dto;};}
        return res;
      };
    });
    async function shot(label,expected){
      const at=await page.evaluate(()=>({ms:Math.round(performance.now()),beat:document.body.dataset.beat||null,phase:document.body.dataset.phase}));
      const filename=mode+'-'+label+'.png';
      const bytes=await page.screenshot({animations:'allow',timeout:10000});
      const after=await page.evaluate(()=>({beat:document.body.dataset.beat||null,phase:document.body.dataset.phase}));
      if(expected && at.beat!==expected)return false;
      await fs.writeFile(path.join(out,filename),bytes);report.screens.push({filename,...at,after});return true;
    }
    async function layout(id){
      return page.locator('#'+id).evaluate(n=>{
        const r=n.getBoundingClientRect();
        return r.width>0 && r.height>0 && r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight;
      });
    }
    async function open(){
      await page.goto(app.origin);await ready(page);await page.locator('#start-match').click();
      await page.locator('#enter-decision').click();await waitPhase(page,'decision');
    }
    async function choose(type,zone,intent){
      await page.locator('[data-pitch-type="'+type+'"]').click();await page.locator('[data-zone="'+zone+'"]').click();await page.locator('#intent').selectOption(intent);
    }
    async function recordTimes(){
      const t=await page.evaluate(()=>window.pitchTimes.at(-1));
      for(const key of ['feedback','send','reply','result','ready'])assert.ok(Number.isFinite(t[key]),key+' missing');
      report.timings.push({feedback:t.feedback-t.click,rpc:t.reply-t.send,reveal:t.result-t.reply,control:t.ready-t.click,afterReply:t.ready-t.reply});
    }
    if(mode==='stopped'){
      const baseline=JSON.parse(await fs.readFile(path.join(out,'../timings/before/C.json'),'utf8'));
      let v=await app.experience.publicView();
      for(const cmd of baseline.commands.slice(0,-1))v=await app.experience.execute({...cmd,sessionId:v.alpha.sessionId});
      const before=snapshot(v,app.experience),last=baseline.commands.at(-1);
      const request={...last,sessionId:v.alpha.sessionId};
      await assert.rejects(app.experience.execute(request),e=>e.confirmation==='RULE_STOP');
      const check=await app.experience.commandStatus(request);
      assert.deepEqual(snapshot(check.view,app.experience),before);report.confirmation=check.confirmation;
      await page.goto(app.origin);await ready(page);await waitPhase(page,'stopped');
      for(const [width,height] of [[1280,720],[1920,1080]]){
        await page.setViewportSize({width,height});assert.ok(await layout('pitch-message'));
        assert.equal(await seen(page,'pitch'),false);assert.equal(await seen(page,'enter-decision'),false);
        assert.match(await page.locator('#pitch-message').innerText(),/0 壞 0 好/);
        await shot('official-'+height);
      }
      await page.locator('#wrist-open').click();assert.ok(await seen(page,'wristband'));await page.keyboard.press('Escape');
      assert.equal(await page.locator('#save').isEnabled(),false);assert.equal(await page.locator('#load').isEnabled(),false);
      assert.ok(await page.locator('#restart-match').isEnabled());report.frame=before;
    }else if(mode==='fixture'){
      await open();
      const v=await app.experience.publicView(),before=snapshot(v,app.experience);
      const stopped=structuredClone(v);
      stopped.view.count={balls:0,strikes:2};stopped.alpha.ruleStop=true;
      stopped.flow={...stopped.flow,status:'SOURCE_BLOCKED',canContinue:false,canReturnAutomatic:false};
      await page.route('**/rpc',route=>{
        const q=route.request().postDataJSON();
        const body=q.method==='commandStatus'?{data:{confirmation:'RULE_STOP',error:'DETAILED_TERMINAL_SETTLEMENT_NOT_ADMITTED',view:stopped}}:{error:'DETAILED_TERMINAL_SETTLEMENT_NOT_ADMITTED',confirmation:'RULE_STOP'};
        return route.fulfill({status:q.method==='commandStatus'?200:400,contentType:'application/json',body:JSON.stringify(body)});
      });
      await page.locator('#pitch').click();await waitPhase(page,'stopped');
      assert.match(await page.locator('#pitch-message').innerText(),/球數維持 0 壞 2 好/);
      assert.equal(await seen(page,'pitch'),false);
      assert.deepEqual(snapshot(await app.experience.publicView(),app.experience),before);
      await shot('simulated-two-strikes');
      await page.setViewportSize({width:1920,height:1080});
      assert.ok(await layout('pitch-message'));await shot('simulated-two-strikes-1080');report.classification='UI fixture only';
    }else if(['before','after','before-second','after-second'].includes(mode)){
      const second=mode.endsWith('-second');
      if(second){
        const baseline=JSON.parse(await fs.readFile(process.argv[5]||path.join(out,'../timings/before/B.json'),'utf8'));
        let v=await app.experience.publicView();
        for(const cmd of baseline.commands){
          v=await app.experience.execute({...cmd,sessionId:v.alpha.sessionId});
          if(cmd.method==='beginDetailedSegment')break;
        }
        await page.goto(app.origin);await ready(page);await page.locator('#enter-decision').click();
      }else await open();
      const pitches=second?[['fastball','middle-middle','challenge'],['fastball','high-inside','challenge'],['slider','low-away','challenge']]:[['slider','low-away','expand'],['fastball','high-inside','challenge']];
      for(const [type,zone,intent] of pitches){
        await choose(type,zone,intent);await page.locator('#pitch').click();await ready(page);
        await page.waitForFunction(()=>window.pitchTimes.at(-1)?.ready);await recordTimes();
      }
      report.frame=snapshot(await app.experience.publicView(),app.experience);
    }else if(mode==='recovery'){
      await open();await choose('slider','low-away','expand');
      for(const [width,height] of [[1920,1080],[1280,720]]){
        await page.setViewportSize({width,height});assert.ok(await layout('pitch'));await shot('decision-'+height);
      }
      const first=snapshot(await app.experience.publicView(),app.experience);
      let drops=0,lostRequest,dropReply=true,dropChecks=true;
      await page.route('**/rpc',async route=>{
        const q=route.request().postDataJSON();
        if(q.method==='submitCatcherIntent' && dropReply){
          dropReply=false;lostRequest=q;
          const res=await route.fetch({timeout:90000});assert.equal(res.status(),200);drops++;return route.abort('connectionreset');
        }
        if(q.method==='commandStatus' && dropChecks)return route.abort('internetdisconnected');
        return route.continue();
      });
      await page.locator('#pitch').focus();await page.keyboard.down('Enter');await page.keyboard.down('Enter');await page.keyboard.up('Enter');
      await waitPhase(page,'unknown');assert.equal(drops,1);assert.equal(await seen(page,'pitch'),false);
      const afterDrop=snapshot(await app.experience.publicView(),app.experience);assert.equal(afterDrop.event,first.event+1);
      assert.equal(Object.keys(afterDrop.receipts).length,Object.keys(first.receipts).length+1);
      assert.equal((await page.evaluate(()=>JSON.parse(sessionStorage.getItem('alpha-pending')))).id,lostRequest.id);
      await shot('unknown');dropChecks=false;await page.locator('#retry').click();await ready(page);
      assert.equal(report.commands.filter(r=>r.method==='submitCatcherIntent').length,1);
      assert.deepEqual(snapshot(await app.experience.publicView(),app.experience),afterDrop);
      assert.match(await page.locator('#last-result').innerText(),/打者 放過/);
      async function evidenceReplay(label){
        const prior=label==='normal'?first:afterDrop;
        const settled=await app.experience.publicView();
        const countOnScreen=()=>page.evaluate(()=>({balls:Number(document.getElementById('balls').textContent),strikes:Number(document.getElementById('strikes').textContent)}));
        await page.locator('#review-event').click();
        for(const beat of ['lift','plate','call']){
          await page.waitForFunction(b=>document.body.dataset.beat===b,beat);
          assert.deepEqual(await countOnScreen(),beat==='call'?settled.view.count:prior.count);
          if(beat==='lift')assert.equal(await page.locator('#zone-location').textContent(),'');
          assert.equal(await page.locator('#pitch-history .pitch-row').count(),beat==='call'?settled.observation.pitches.length:settled.observation.pitches.length-1);
          if(beat==='plate'){
            const geometry=await page.evaluate(()=>{
              const a=document.querySelector('#actor-batter').getBoundingClientRect(),z=document.querySelector('#result-zone').getBoundingClientRect();
              return {batterRight:a.right,zoneLeft:z.left,clears:a.right<=z.left};
            });report.zoneGeometry??=[];report.zoneGeometry.push(geometry);assert.ok(geometry.clears);
          }
          assert.ok(await shot(label+'-'+beat,beat));
        }
        await ready(page);
      }
      await evidenceReplay('normal');assert.deepEqual(snapshot(await app.experience.publicView(),app.experience),afterDrop);
      await page.unroute('**/rpc');await choose('fastball','high-inside','challenge');
      let offline=true,firstRequest,secondRequest,release;
      const delay=new Promise(r=>release=r);
      await page.route('**/rpc',async route=>{
        const q=route.request().postDataJSON();
        if(q.method==='submitCatcherIntent'){
          if(offline){firstRequest=q;return route.abort('internetdisconnected');}
          secondRequest=q;await delay;
        }
        if(offline && q.method==='commandStatus')return route.abort('internetdisconnected');
        return route.continue();
      });
      await page.locator('#pitch').dblclick();await waitPhase(page,'unknown');
      assert.deepEqual(snapshot(await app.experience.publicView(),app.experience),afterDrop);
      offline=false;await page.locator('#retry').click();
      await page.waitForFunction(()=>document.querySelector('#wait-time').textContent.includes('秒'));
      assert.ok(await layout('pitch-message'));assert.ok(await seen(page,'pitch-notice'));
      assert.equal(await seen(page,'pitch-caption'),false);assert.equal(await seen(page,'pitch'),false);
      await shot('waiting');release();await ready(page);assert.deepEqual(secondRequest,firstRequest);
      const end=snapshot(await app.experience.publicView(),app.experience);
      assert.equal(Object.keys(end.receipts).length,Object.keys(afterDrop.receipts).length+1);
      await page.setViewportSize({width:1920,height:1080});await evidenceReplay('last');
      await page.locator('#review-event').click();await page.keyboard.press('Escape');await ready(page);
      await page.locator('#reduced').check();await page.locator('#review-event').click();await ready(page);
      assert.equal(await page.locator('#voice').isChecked(),false);
      assert.deepEqual(snapshot(await app.experience.publicView(),app.experience),end);
      const bytes=await app.experience.officialJSON();
      await page.locator('#save').click();await ready(page);await page.locator('#load').click();await ready(page);
      assert.equal(await app.experience.officialJSON(),bytes);assert.deepEqual(snapshot(await app.experience.publicView(),app.experience),end);
      await page.locator('#restart-match').click();await page.locator('#pregame').waitFor({state:'visible',timeout:90000});
      assert.equal(await seen(page,'review-event'),false);assert.equal((await app.experience.publicView()).alpha.mode,'PREGAME');
      report.postCommitDrop={before:first,after:afterDrop,mutationRequests:1};
      report.beforeOwnerDrop={retriedIdentical:true,after:end};report.nativeSaveExact=true;
    }else throw Error('unknown mode');
    assert.deepEqual(report.errors,[]);report.status='PASS';
  }finally{
    await fs.writeFile(path.join(out,mode+'.json'),JSON.stringify(report,null,2));
    await browser?.close();await app.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
