import fs from 'node:fs';
import assert from 'node:assert/strict';
// Node equivalent of the two HTTP module aliases in alpha/server.cjs.
const url=file=>new URL(file,import.meta.url).href;
const src=fs.readFileSync(new URL('../../alpha/public/pitch-playback.mjs',import.meta.url),'utf8')
 .replace('./director.mjs',url('../../integration/catcher-groundout-ready-v0-5a1-2026-12-05/candidate/public/director.mjs'))
 .replace('./scene.mjs',url('../../alpha/public/scene.mjs'));
const {PitchDirector,verdict,commentaryLine,createAudio}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const director=new PitchDirector({reduced:()=>true});
const saved=Math.random;
Math.random=()=>{throw Error('unexpected random draw');};
try{
 for(const [batterAction,pitchResult,result,expected] of [
  ['take','calledStrike',null,'見逃好球'],['take','calledStrike','strikeout','見逃三振'],
  ['swing','swingingStrike',null,'揮棒落空'],['swing','swingingStrike','strikeout','揮空三振'],
  ['swing','ballInPlay','single','一壘安打'],['take','ball','walk','四壞保送'],['swing','foul',null,'界外球'],
  ['swing','ballInPlay','out','飛球接殺'],['swing','ballInPlay','out','滾地出局']]){
   const event={type:'pitchCountResolved',eventId:'fixture'},events=[event];
   if(result==='out')events.push({type:expected==='飛球接殺'?'flyBallCatchResolution':'defensivePlay'});
   const pitch={batterAction,pitchResult,actualPitch:{pitchType:'slider',location:'outer-low'},countBefore:{strikes:2}};
   const frame={before:{importance:{level:2}},after:{importance:{level:3}},event,events,pitch,pa:result?{result,defenseKind:expected==='滾地出局'?'groundout':null}:null};
   const initial=structuredClone(frame);
   for(const replay of [false,true]){
    const beats=[];await director.pitch(frame,{beat:b=>beats.push(b),reveal:()=>beats.push('call'),end:()=>beats.push('end'),replay});
    assert.deepEqual(frame,initial);assert.equal(verdict(frame),expected);assert.ok(commentaryLine(frame).includes(expected));
    assert.deepEqual(beats.slice(0,8),['set','lift','stride','accelerate','release',batterAction,'plate','follow']);
    assert.deepEqual(beats.slice(-3),['call','reset','end']);
   }
   console.log('PASS FIXTURE',expected);
 }
 const audio=createAudio(()=>false,()=>false,()=>false);
 audio.unlock();audio.impact('bat');audio.speak('fixture');audio.cancel();
}finally{Math.random=saved;}
