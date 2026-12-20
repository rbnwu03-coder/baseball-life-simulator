'use strict';
// Build a separate sealed candidate from the exact 0.5-A source. Never edit the imported tree.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const parent=path.resolve(__dirname,'../integration');
const original=path.join(parent,'catcher-fast-match-v0-5a-2026-12-04/candidate');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const changes={
 // All installations in factory and first-host deep-freeze their committed snapshots.
 'bip-flow-runtime/factory.cjs':[
  ["function createFactory(",`const exposed=new WeakMap();
function snapshotView(value){
 if(!Object.isFrozen(value))return J.freeze(J.copy(value));
 if(!exposed.has(value))exposed.set(value,J.freeze(J.copy(value)));
 return exposed.get(value);
}
function createFactory(`],
  ["inspect:()=>J.freeze(J.copy(live.match)),receipts:()=>J.freeze(J.copy(live.receipts))",
   "inspect:()=>snapshotView(live.match),receipts:()=>snapshotView(live.receipts)"]],
 'bip-runtime/first-host.cjs':[
  ["function inspect(){const v=companion.inspect();",`const companionViews=new WeakMap(),liveViews=new WeakMap();
 function inspect(){
  if(live&&!companionViews.has(companion))companionViews.set(companion,companion.inspect());
  const v=live?companionViews.get(companion):companion.inspect();
  if(live&&!liveViews.has(live))liveViews.set(live,freeze(copy({match:live.match,receipts:live.receipts,initializationReceipt:live.initializationReceipt})));
  const view=live&&liveViews.get(live);`],
  ["...copy(v),detailedMatch:live?copy(live.match):null,detailedInitializationReceipt:live?copy(live.initializationReceipt):null,detailedReceipts:live?copy(live.receipts):{},sessionGeneration:generation,continuedMatch:flow?copy(flow.inspect()):null",
   "...v,detailedMatch:view?view.match:null,detailedInitializationReceipt:view?view.initializationReceipt:null,detailedReceipts:view?view.receipts:{},sessionGeneration:generation,continuedMatch:flow?flow.inspect():null"]],
 'bip-runtime/producer.cjs':[
  ["t.depth==='medium'&&t.direction==='middle'", "t.depth==='medium'&&['middle','leftSide','rightSide'].includes(t.direction)"]],
 'bip-runtime/defense-source.cjs':[
  ["truth.depth==='medium'&&truth.direction==='middle'", "truth.depth==='medium'&&['middle','leftSide','rightSide'].includes(truth.direction)"],
  ["op.primaryPosition==='CF'", "op.primaryPosition===({leftSide:'LF',middle:'CF',rightSide:'RF'})[truth.direction]"],
  ["actor.defensivePosition==='CF'", "actor.defensivePosition===op.primaryPosition"]],
 'bip-runtime/segment-host.cjs':[
  // Legacy host stops advancing once the mixed flow takes ownership.
  ["const legacyState=()=>legacy.inspect()", `const legacyViews=new WeakMap();
 const legacyState=()=>{
   if(!flow)return legacy.inspect();
   if(!legacyViews.has(legacy))legacyViews.set(legacy,legacy.inspect());
   return legacyViews.get(legacy);
 }`],
  ["...copy(state),continuedMatch:flow?copy(flow.inspect())","...state,continuedMatch:flow?flow.inspect()"],
  ["[copy(state.detailedMatch)]","[state.detailedMatch]"],
  ["...copy(state),detailedMatch:m","...state,detailedMatch:m"],
  ["...copy(state.detailedReceipts)","...state.detailedReceipts"],
  ["continuedMatch:copy(flow.inspect()),segmentMode:mode,segmentArchive:[copy(state.detailedMatch),copy(m)]","continuedMatch:flow.inspect(),segmentMode:mode,segmentArchive:[state.detailedMatch,m]"]],
 'bip-host.cjs':[
  ["function publicStateBody(){const state=current.inspect(),","let projected=null; function publicStateBody(){const state=current.inspect();projected=state;const "],
  ["invoke:(method,input)=>reads.run(()=>invoke(method,input)),inspectPrivate:()=>current.inspect()",`invoke:(method,input)=>{if(!method.startsWith('get'))projected=null;return reads.run(()=>invoke(method,input)).catch(e=>{projected=null;throw e;});},inspectPrivate:()=>projected||current.inspect()`]]
};
// Gameplay source identity feeds PA IDs and sampler inputs. Keep the original
// source contract pinned independently of the new executable and Save seal.
const sourcePin="'b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2'";
for(const name of ['first-source','segment-source','live-source','live-transaction','segment-host','single-terminal','contract']){
 const file='bip-runtime/'+name+'.cjs';
 const src=fs.readFileSync(path.join(original,file),'utf8');
 for(const match of src.matchAll(/implementationDigest(===|:|=)(?:I|require\('\.\/integrity.cjs'\))\.digest\(\)/g)){
   const before=match[0],after='implementationDigest'+match[1]+sourcePin;
   if(!(changes[file]||=[]).some(([k])=>k===before))changes[file].push([before,after]);
 }
}
changes['bip-runtime/live-source.cjs'].push(['runtimeDigest:canonical.implementationDigest',"runtimeDigest:require('./integrity.cjs').digest()"]);
changes['bip-observation.cjs']=[['source.implementationDigest===RUNTIME_DIGEST','source.implementationDigest==='+sourcePin]];
function build(){
 const raw=fs.readFileSync(path.join(original,'segment-manifest.json'));
 if(sha(raw)!=='b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2')throw Error('BASE_PIN');
 const manifest=JSON.parse(raw), patches=new Map();
 manifest.version='behind-home-plate/0.2';
 for(const [file,edits] of Object.entries(changes)){
   const row=manifest.files.find(r=>r.file===file);
   let src=fs.readFileSync(path.join(original,file),'utf8');
   if(sha(src)!==row.sha256)throw Error(file);
   for(const [before,after] of edits){
     if(!src.includes(before))throw Error('AMBIGUOUS_PATCH '+before);
     src=src.replaceAll(before,()=>after);
   }
   patches.set(file,src);row.sha256=sha(src);
 }
 const data=JSON.stringify(manifest,null,2)+'\n',digest=sha(data);
 if(digest!=='1f9ca323b2cd0349c3d3d0c67d7e87391c5db3bcfcf39a2506c4f72337b614d8')throw Error('CANDIDATE_02_PIN_DRIFT');
 const pin="module.exports="+JSON.stringify({manifestSha256:digest})+";\n";
 const base=path.join(parent,'bhp02-generated'),dir=path.join(base,digest.slice(0,16));
 fs.mkdirSync(base,{recursive:true});
 if(!fs.existsSync(dir)){
   const tmp=fs.mkdtempSync(path.join(base,'staging-'));
   fs.cpSync(original,tmp,{recursive:true});
   for(const [file,src] of patches)fs.writeFileSync(path.join(tmp,file),src);
   fs.writeFileSync(path.join(tmp,'segment-manifest.json'),data);
   fs.writeFileSync(path.join(tmp,'segment-pin.cjs'),pin);
   try{fs.renameSync(tmp,dir);}catch(e){if(!fs.existsSync(dir))throw e;}
 }
 if(fs.readFileSync(path.join(dir,'segment-pin.cjs'),'utf8')!==pin||sha(fs.readFileSync(path.join(dir,'segment-manifest.json')))!==digest)throw Error('BUILD_DRIFT');
 for(const row of manifest.files)if(sha(fs.readFileSync(path.join(dir,row.file)))!==row.sha256)throw Error('BUILD_DRIFT '+row.file);
 return dir;
}
module.exports=process.env.BHP_HISTORICAL_TEST==='1'?original:build();
