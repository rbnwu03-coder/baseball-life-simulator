'use strict';
// V8 CPU samples, inclusive per stack (including recursive calls only once).
const fs=require('node:fs');
const profile=JSON.parse(fs.readFileSync(process.argv[2]));
const stages={
 native:/producer.cjs:execute$|:resolveNextPitch$/,terminal:/:settle$/,inspection:/:inspect$|:inspectPrivate$/,
 copy:/:copy$/,structuredClone:/:structuredClone$/,json:/:JSON.stringify$|:stringify$/,
 sha256:/crypto\/hash:|:sha$|:hash$/,integrity:/integrity.cjs:(verify|resident|readVerified)$|:getIntegrityIssues$/,
 replay:/:(fold|foldUncached|validateMatch|verifyRecord|prefixRecordDigest)$/,
 public:/:(publicStateBody|publicState)$|alpha\/session.cjs:project$/,observation:/:projectObservation$/,
 matchup:/matchup.cjs:project$/,commentary:/commentary.cjs:project$/,
 gameRecord:/:(recordEvent|recordNativeEvent|withRecordGroup|validateRecord|validateAndApply)$/,
 save:/:(save|exportJSON|snapshot)$/,load:/:(load|restore|restoreJSON|restoreBody)$/,takeover:/:beginDetailedSegment$/,
 fileIO:/:(open|readFileSync|lstat|readSync|realpathSync)$/,canonical:/:canonical$/,data:/:jsonData$/,freeze:/:freeze$/
};
const index=new Map(profile.nodes.map(n=>[n.id,n]));
for(const n of profile.nodes)for(const id of n.children||[])index.get(id).parent=n;
const time=Object.fromEntries(Object.keys(stages).map(k=>[k,0])),self={};
let elapsed=0;
for(const [i,id] of profile.samples.entries()){
 let node=index.get(id),stack=[],dt=profile.timeDeltas[i]/1000;elapsed+=dt;
 while(node){stack.push(node.callFrame.url.split('/').slice(-2).join('/')+':'+node.callFrame.functionName);node=node.parent;}
 self[stack[0]]=(self[stack[0]]||0)+dt;
 for(const [name,re] of Object.entries(stages))if(stack.some(f=>re.test(f)))time[name]+=dt;
}
const sort=x=>Object.fromEntries(Object.entries(x).sort((a,b)=>b[1]-a[1]).slice(0,25).map(([k,v])=>[k,Math.round(v)]));
fs.writeFileSync(process.argv[3],JSON.stringify({samples:profile.samples.length,elapsedMs:Math.round(elapsed),inclusiveMs:sort(time),selfMs:sort(self)},null,2));