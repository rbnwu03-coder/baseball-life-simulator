'use strict';
// Take stills from official replays. Stretch only screenshot holds, never gameplay.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),os=require('node:os'),assert=require('node:assert/strict');
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
async function main(){
 const host=await require('../../alpha/server.cjs').createServer({port:0,directory:fs.mkdtempSync(path.join(os.tmpdir(),'bhp-story-'))});
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
   let id=0;Object.defineProperty(crypto,'randomUUID',{value:()=> '00000000-0000-4000-8000-'+String(++id).padStart(12,'0')});
   const timer=window.setTimeout;
   window.setTimeout=(cb,ms,...args)=>timer(cb,window.hold&&document.body?.dataset.beat&&ms>=90?Math.max(ms,650):ms,...args);
 });
 const ready=()=>page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:90000});
 const click=id=>page.locator('#'+id).click();
 const shot=async(name,beat)=>{
   if(beat)await page.waitForFunction(b=>document.body.dataset.beat===b,beat,{timeout:8000});
   await page.waitForTimeout(beat?155:60);
   await page.screenshot({path:path.join(out,name+'.png')});
   if(beat)assert.equal(await page.evaluate(()=>document.body.dataset.beat),beat);
 };
 await page.goto(host.origin);await ready();await click('start-match');await ready();await shot('01-entry');
 await click('enter-decision');await page.locator('[data-pitch-type="slider"]').click();await page.locator('[data-zone="low-away"]').click();await page.selectOption('#intent','expand');
 await shot('02-target');await click('pitch');await shot('03-sign');await ready();
 const replay=async(list)=>{
   const digest=(await host.experience.publicView()).report.recordDigest;
   await page.evaluate(()=>window.hold=true);await click('review-event');
   for(const [name,beat] of list)await shot(name,beat);
   await ready();await page.evaluate(()=>window.hold=false);
   assert.equal((await host.experience.publicView()).report.recordDigest,digest);
 };
 await replay([['04-lift','lift'],['05-stride','stride'],['06-release','release'],['08-take','take'],['09-receive','plate'],['10-zone','follow'],['11-call','call']]);
 await shot('12-next');
 await page.setViewportSize({width:1920,height:1080});
 await page.locator('[data-pitch-type="fastball"]').click();await page.locator('[data-zone="high-inside"]').click();await page.selectOption('#intent','challenge');
 await click('pitch');await ready();await replay([['07-swing','swing'],['13-settlement','call']]);
 await page.setViewportSize({width:1280,height:720});
 const cdp=await page.context().newCDPSession(page),frames=[];
 cdp.on('Page.screencastFrame',f=>{frames.push([f.metadata.timestamp,f.data]);void cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId});});
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:1280,maxHeight:720});
 await click('review-event');await ready();await cdp.send('Page.stopScreencast');
 const encoder=await browser.newPage();
 const images=await encoder.evaluate(async frames=>{
   const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;
   const ctx=canvas.getContext('2d'),out=[];
   for(const [,data] of frames){
     const img=new Image();img.src='data:image/jpeg;base64,'+data;await img.decode();
     ctx.drawImage(img,0,0);out.push(canvas.toDataURL('image/webp',.90).split(',')[1]);
   }
   return out;
 },frames);
 // WebP lossy frames are VP8 keyframes. Mux each once with its captured time.
 const hex=s=>Buffer.from(s,'hex'),cat=Buffer.concat;
 const num=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
 function el(id,...data){
   const bytes=cat(data);
   assert.ok(bytes.length<0xfffffff);
   return cat([hex(id),num(0x10000000+bytes.length),bytes]);
 }
 const uint=(id,v)=>el(id,num(v)),str=(id,v)=>el(id,Buffer.from(v));
 const header=el('1a45dfa3',uint('4286',1),uint('42f7',1),uint('42f2',4),uint('42f3',8),str('4282','webm'),uint('4287',2),uint('4285',2));
 const duration=Buffer.alloc(8);duration.writeDoubleBE((frames.at(-1)[0]-frames[0][0])*1000+40);
 const info=el('1549a966',uint('2ad7b1',1000000),str('4d80','BHP'),str('5741','BHP'),el('4489',duration));
 const tracks=el('1654ae6b',el('ae',uint('d7',1),uint('73c5',1),uint('83',1),str('86','V_VP8'),el('e0',uint('b0',1280),uint('ba',720))));
 const blocks=images.map((s,i)=>{
   const buf=Buffer.from(s,'base64'),idx=buf.indexOf('VP8 ');
   assert.ok(idx>0);
   const h=hex('81000080');h.writeInt16BE(Math.round((frames[i][0]-frames[0][0])*1000),1);
   return el('a3',h,buf.subarray(idx+8,idx+8+buf.readUInt32LE(idx+4)));
 });
 const movie=cat([header,el('18538067',info,tracks,el('1f43b675',uint('e7',0),...blocks))]);
 assert.ok(movie.length>50000);
 const played=await encoder.evaluate(async b64=>{
   const v=document.createElement('video');v.muted=true;
   const done=new Promise((res,rej)=>{v.onended=()=>res([v.duration,v.videoWidth,v.getVideoPlaybackQuality().totalVideoFrames]);v.onerror=()=>rej(Error('decode'));});
   v.src='data:video/webm;base64,'+b64;await v.play();return done;
 },movie.toString('base64'));
 assert.ok(played[0]>1&&played[1]===1280&&played[2]>10);console.log('Decoded',played);
 fs.writeFileSync(path.join(out,'replay.webm'),movie);
 for(const speed of ['3','8']){await page.selectOption('#speed',speed);await click('review-event');await ready();}
 assert.deepEqual(errors,[]);console.log('PASS',frames.length,frames.at(-1)[0]-frames[0][0]);
 }finally{await browser.close();await host.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
