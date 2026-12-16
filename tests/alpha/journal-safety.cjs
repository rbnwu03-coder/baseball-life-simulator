'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {createExperience,sha}=require('../../alpha/session.cjs');
async function main(){
 const x=await createExperience({directory:path.resolve('.alpha/safety-'+crypto.randomUUID()),seed:2});let v=await x.publicView(),i=0;
 const command=async(method,input={})=>{const q={method,input,id:'safety:command:'+(++i),sessionId:v.alpha.sessionId};v=await x.execute(q);return q;};
 await command('start');const note=await command('note',{personId:v.matchup.batter.personId,text:'私人假說，不改寫正式能力。'});
 const before=sha(x.inspect());await command('save');const bytes=await fs.readFile(x.saveFile,'utf8');await command('load');
 await assert.rejects(x.execute(note),/ALPHA_COMMAND_FROM_PREVIOUS_LOAD/);assert.equal(sha(x.inspect()),before);
 const original=JSON.parse(bytes);for(const [name,edit]of [['seed',b=>b.seed=7],['lifecycle',b=>b.started='yes'],['future-note',b=>b.journal.notes[0].asOfSequence=9999]]){
  const bad=structuredClone(original);edit(bad);const{checksum,...body}=bad;bad.checksum=sha(body);await fs.writeFile(x.saveFile,JSON.stringify(bad));
  await assert.rejects(command('load'));assert.equal(sha(x.inspect()),before);console.log('PASS_REJECT_'+name);
 }
 await fs.writeFile(x.saveFile,bytes);await command('load');assert.equal(sha(x.inspect()),before);
 const report={status:'PASS',previousLoadReceiptRejected:true,resealedSeedMismatchRejected:true,resealedLifecycleTypeRejected:true,resealedFutureNoteRejected:true,committedStatePreservedOnEveryFailure:true,legitimateLoadAfterFailures:true,formalPitchCount:0};
 await fs.writeFile(path.resolve('docs/game-design/behind-home-plate/integrated-match-alpha-v0-1/evidence/journal-safety.json'),JSON.stringify(report,null,2));console.log('PASS_ALPHA_JOURNAL_SAFETY');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
