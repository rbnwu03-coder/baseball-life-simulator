'use strict';
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),os=require('node:os'),assert=require('node:assert/strict');
const out=path.resolve(process.argv[2]),mode=process.argv[3],seed=Number(process.argv[4]||2);
fs.mkdirSync(out,{recursive:true});
async function main(){
 const host=await require('../../alpha/server.cjs').createServer({port:0,seed,directory:fs.mkdtempSync(path.join(os.tmpdir(),'bhp-timing-'))});
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const rows=[],errors=[],report={seed,mode,chrome:browser.version(),rows,errors};
 const save=()=>fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(report,null,2));
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  let n=0;Object.defineProperty(crypto,'randomUUID',{value:()=> '00000000-0000-4000-8000-'+String(++n).padStart(12,'0')});
  const now=()=>performance.now(),el=id=>document.getElementById(id);
  document.addEventListener('click',e=>{
   if(!e.target.closest('#pitch,#review-event'))return;
   const t=window.trace={start:now(),speed:el('speed').value,reduced:el('reduced').checked,beats:[]};
   const observer=new MutationObserver(()=>{
    const {phase,beat,ready}=document.body.dataset;
    const name=beat||phase;
    if(t.beats.at(-1)?.name!==name)t.beats.push({name,ms:Math.round(now()-t.start),count:[el('balls').innerText,el('strikes').innerText]});
    if(ready==='true'){t.control=Math.round(now()-t.start);observer.disconnect();}
   });observer.observe(document.body,{attributes:true});
  },true);
  const request=window.fetch;
  window.fetch=async(...args)=>{
   const q=JSON.parse(args[1]?.body||'null'),t=q?.method==='submitCatcherIntent'&&window.trace;
   if(t)t.send=now();
   const res=await request(...args);
   if(t){const json=res.json.bind(res);res.json=async()=>{const dto=await json();t.rpc=Math.round(now()-t.send);t.reply=Math.round(now()-t.start);t.pitch=dto.data?.observation.pitches.at(-1);t.record=dto.data?.report.recordDigest;return dto;};}
   return res;
  };
 });
 const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
 const click=id=>page.locator('#'+id).click();
 await page.goto(host.origin);await ready();await click('start-match');await ready();await click('enter-decision');
 const run=async(id,skip=false)=>{
  await click(id);
  if(skip){await page.waitForFunction(()=>document.body.dataset.beat==='lift');await click('pitch-skip');}
  await ready();await page.waitForTimeout(300);
  const t=await page.evaluate(()=>({...window.trace,retained:document.querySelector('#last-result').innerText}));
  t.presentation=t.control-(t.reply||0);
  const call=t.beats.findIndex(b=>b.name==='call');
  t.hold=call<0?0:(t.beats[call+1]?.ms??t.control)-t.beats[call].ms;
  rows.push(t);save();console.log(id,t.speed,t.presentation,t.hold,t.pitch?.pitchResult);
 };
 const video=mode==='after7',frames=[];
 const cdp=await page.context().newCDPSession(page);
 if(video){
  cdp.on('Page.screencastFrame',f=>{frames.push([f.metadata.timestamp,f.data]);void cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId});});
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:86,maxWidth:1280,maxHeight:720,everyNthFrame:2});
  await page.waitForTimeout(400);
 }
 for(let i=0;i<3;i++){
  if(!await page.locator('#pitch').isVisible())break;
  await page.locator('[data-pitch-type="slider"]').click();await page.locator('[data-zone="low-away"]').click();await page.selectOption('#intent','expand');
  if(mode.endsWith('Fast'))await page.selectOption('#speed',i?'8':'3');
  if(video&&!i)await page.waitForTimeout(500);
  await run('pitch',mode==='afterSkip'&&!i);
  if(video){
   if(!i){await page.waitForTimeout(850);await cdp.send('Page.stopScreencast');}
   const text=rows[i].retained;
   for(const field of ['第 '+(i+1)+' 球','要求 滑球・低外角','實投','mph','打者 放過','判決','→'])assert.ok(text.includes(field),text);
   await page.locator('[data-zone="high-inside"]').click();
   assert.equal(await page.locator('#last-result').innerText(),text);
   assert.ok(await page.locator('#pitch').isEnabled());
   assert.ok(await page.locator('#wrist-open').isEnabled());
   await page.screenshot({path:path.join(out,'retained-'+(i+1)+'.png')});
  }
 }
 if(video)assert.equal(rows.length,3);
 const digest=(await host.experience.publicView()).report.recordDigest;
 for(const speed of ['1','3','8','1','1']){await page.selectOption('#speed',speed);await run('review-event',rows.at(-1)?.speed==='8');}
 await page.locator('#reduced').check();await run('review-event');
 assert.equal((await host.experience.publicView()).report.recordDigest,digest);
 if(video)report.video=await require('./encode-021.cjs')(browser,frames,out);
 assert.deepEqual(errors,[]);report.pass=true;
 }finally{save();await browser.close();await host.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});