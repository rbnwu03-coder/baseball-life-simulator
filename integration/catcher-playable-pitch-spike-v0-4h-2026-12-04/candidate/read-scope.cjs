'use strict';
// Rebuildable PC inspection data, scoped to one request. The original Host
// still admits and commits every command and validates every Save/Restore.
const {AsyncLocalStorage}=require('node:async_hooks');
const VERSION='pc-derived-inspection-scope/0.4-D';
function createReadScope({enabled=true}={}){
 const storage=new AsyncLocalStorage();let epoch=0,nextOwner=0;const counts={misses:0,hits:0,invalidations:0};
 const writes=new Set(['advanceProfessionalDetailedPitch','beginDetailedSegment','handoffDetailedSegment','continueMatch','restoreJSON','importLegacyJSON','importPreviousJSON','initializeDetailedPA','admitSource','generateSource','admitRepertoire','prepareMental','dispatchWorld','newGame','prepare']);
 function invalidate(){epoch++;counts.invalidations++;}
 function wrap(host){const id=++nextOwner,out={};for(const [name,fn]of Object.entries(host)){
  if(typeof fn!=='function'){out[name]=fn;continue;}
  if(name==='inspect'){out[name]=(...args)=>{const scope=storage.getStore();if(!enabled||!scope)return fn.apply(host,args);const old=scope.memo;if(old&&old.owner===id&&old.epoch===epoch&&old.version===VERSION){counts.hits++;return old.value;}const value=fn.apply(host,args),d=value?.detailedMatch,m=value?.continuedMatch;counts.misses++;scope.memo={version:VERSION,owner:id,epoch,value,sourceDigest:d?.professionalSource.digest||null,eventSequence:d?.detailedEvents.at(-1)?.sequence??null,ledgerLength:m?.simulationLog.length??null,rngCursor:m?.simulationCursor??d?.rng.cursor??null};return value;};continue;}
  if(writes.has(name)){out[name]=(...args)=>{invalidate();let result;try{result=fn.apply(host,args);}catch(e){invalidate();throw e;}if(result&&typeof result.then==='function')return result.finally(invalidate);invalidate();return result;};continue;}
  out[name]=(...args)=>fn.apply(host,args);
 }return Object.freeze(out);}
 return Object.freeze({wrap,run:fn=>enabled?storage.run({memo:null},fn):fn(),statistics:()=>({...counts,version:VERSION,epoch}),invalidate});
}
module.exports=Object.freeze({createReadScope,VERSION});
