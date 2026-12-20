'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.argv[2]);
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f+'.json')));
const summary={};
for(const run of ['profile','plain']){
 const [a,b]=['before','after'].map(stage=>read(stage+'/'+(run==='profile'?'B':'B-plain')));
 assert.equal(a.cpu,b.cpu);assert.equal(a.node,b.node);assert.equal(a.seed,b.seed);
 assert.deepEqual(a.commands,b.commands);assert.equal(a.rows.length,21);
 for(const [i,r] of a.rows.entries()){
  const s=b.rows[i];
  for(const key of ['id','before','after','error','receipt','action','result','actual','pa'])assert.deepEqual(r[key],s[key],key);
  assert.equal(s.error,null);
 }
 const mean=values=>values.reduce((a,b)=>a+b)/values.length;
 const measures=j=>{
  const row=n=>j.rows[n-1].ms;
  return [row(2),row(3),mean(j.rows.filter(r=>r.method==='continueMatch').map(r=>r.ms)),row(16),row(17),row(18),row(19),row(20),row(21)];
 };
 const after=measures(b);
 summary[run]=measures(a).map((v,i)=>[+v.toFixed(1),+after[i].toFixed(1),+(100*(1-after[i]/v)).toFixed(1)]);
}
const old=read('before/C'),fixed=read('after/C');
assert.deepEqual(fixed.commands.slice(0,15),old.commands);
assert.equal(old.rows[14].confirmation,'RULE_STOP');
for(const [i,row] of old.rows.entries()){
 assert.deepEqual(row.before,fixed.rows[i].before);
 if(i<14)assert.deepEqual(row.after,fixed.rows[i].after);
}
assert.equal(fixed.rows[14].fly.position,'左外野手');
assert.equal(fixed.rows[14].after.outs,1);assert.equal(fixed.rows[18].after.outs,2);
assert.ok(fixed.rows.every(r=>!r.error));
console.log(JSON.stringify(summary,null,2));