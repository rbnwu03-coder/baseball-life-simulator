'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
async function main(){
 const{screenColumns,locationZone}=await import('../../alpha/public/scene.mjs');
 assert.deepEqual(screenColumns('R'),['inside','middle','away']);assert.deepEqual(screenColumns('L'),['away','middle','inside']);assert.equal(screenColumns('S'),null);
 assert.equal(locationZone('inner-high-edge'),'high-inside');assert.equal(locationZone('outer-low-chase'),null);
 const{PresentationDirector}=await import('../../integration/catcher-groundout-ready-v0-5a1-2026-12-05/candidate/public/director.mjs');
 // FIXTURE for presentation lifecycle only, never sent to a Match Owner.
 const a=[{type:'pitchCountResolved',sequence:1,eventId:'PRESENTATION_FIXTURE_A'}],b=[{type:'pitchCountResolved',sequence:2,eventId:'PRESENTATION_FIXTURE_B'}],seen=[];
 const d=new PresentationDirector({onPhase:()=>{},onReveal:p=>seen.push(p.eventId),onEnd:()=>{},reduced:()=>false});
 const savedRandom=Math.random;Math.random=()=>{throw Error('PRESENTATION_RANDOM_FORBIDDEN');};
 try{const first=d.play(a);const second=d.play(b);d.skip();await Promise.all([first,second]);assert.deepEqual(seen,['PRESENTATION_FIXTURE_B']);const before=JSON.stringify(b);await d.play(b,{replay:true});assert.equal(JSON.stringify(b),before);assert.deepEqual(seen,['PRESENTATION_FIXTURE_B','PRESENTATION_FIXTURE_B']);}
 finally{Math.random=savedRandom;}
 const report={status:'PASS',classification:'PRESENTATION_FIXTURE_ONLY',RAndLColumnsMirror:true,switchStanceRemainsUnknown:true,outsideCategoryDoesNotInventPrecisePoint:true,cancelledCallbackDoesNotReveal:true,skipAndReplayDoNotMutateInput:true,noPresentationMathRandom:true,nativeEvidence:'package-a.json plus browser-panels.json; this fixture does not prove a Native result'};
 await fs.writeFile('docs/game-design/behind-home-plate/integrated-match-alpha-v0-1/evidence/presentation.json',JSON.stringify(report,null,2));console.log('PASS_PRESENTATION_LIFECYCLE');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
