'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async function encode(browser,frames,out){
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
 fs.writeFileSync(path.join(out,'live.webm'),movie);

 await encoder.close();
 return played;
};