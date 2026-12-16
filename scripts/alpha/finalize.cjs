'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),docs=path.join(root,'docs/game-design/behind-home-plate/integrated-match-alpha-v0-1'),evidence=path.join(docs,'evidence');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const git=(cwd,args)=>cp.execFileSync('git',['-c','safe.directory='+cwd.replaceAll('\\','/'),...args],{cwd,encoding:'utf8',windowsHide:true});
async function files(dir){let all=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){const f=path.join(dir,e.name);all.push(...e.isDirectory()?await files(f):[f]);}return all;}
async function main(){
 const baseline=JSON.parse(await fs.readFile(path.join(evidence,'baseline.json'),'utf8'));
 for(const row of baseline.files){const imported=await fs.readFile(path.join(root,row.file)),original=await fs.readFile(path.join(baseline.source,row.file));assert.equal(sha(imported),row.sha256,row.file);assert.equal(sha(original),row.sha256,'ORIGINAL_SOURCE_DRIFT:'+row.file);}
 const before={branch:baseline.sourceBranch,head:baseline.baselineSHA,status:baseline.originalStatus,diffSha:baseline.originalDiffSha,stagedSha:baseline.originalStagedSha};
 const after={branch:git(baseline.source,['branch','--show-current']).trim(),head:git(baseline.source,['rev-parse','HEAD']).trim(),status:git(baseline.source,['status','--short']),diffSha:sha(git(baseline.source,['diff','--binary'])),stagedSha:sha(git(baseline.source,['diff','--cached','--binary']))};assert.deepEqual(after,before);
 const required=['package-a.json','native-contracts.json','browser-panels.json','browser-match.json','ui-command-replay.json','journal-safety.json','second-active-restore.json','presentation.json','automatic-manga.json','http.json','offline-retry.json','pause.json','creator-startup.json'];
 const checks=[];for(const name of required){const value=JSON.parse(await fs.readFile(path.join(evidence,name),'utf8'));assert.equal(value.status,'PASS',name);checks.push({file:'evidence/'+name,status:'PASS',sha256:sha(await fs.readFile(path.join(evidence,name)))});}
 for(const name of ['README.md','IMPLEMENTATION-MATRIX.md','DELIVERY-REPORT.md','VERIFICATION-REPORT.md','PLAYTEST-GUIDE.md','OPEN-DESIGN-DECISIONS.md','EVIDENCE-INDEX.md']){
  const text=await fs.readFile(path.join(docs,name),'utf8');for(const m of text.matchAll(/\]\(([^)]+)\)/g)){if(/^(https?:|#)/.test(m[1]))continue;await fs.access(path.resolve(docs,m[1].split('#')[0]));}
 }
 const branch=git(root,['branch','--show-current']).trim();assert.equal(branch,'feat/bhp-integrated-match-experience-alpha-v0-1');
 const codeCheckpoint=git(root,['rev-parse','HEAD']).trim();
 const verification={status:'PASS',overall:'PARTIAL PASS — PLAYTEST WITH LIMITATIONS',sourceBytePreservation:true,originalMainWorkingTreePreserved:true,original:after,importedFilesVerified:baseline.files.length,runtimeDigest:'b2bffd98c23f434fce2f329cb06f3986e96e36204dc7346d999b1541216953f2',branch,worktree:root,codeCheckpoint,gateA:'PASS_WITH_ORIGINAL_ADMISSION_LIMITS',gateB:'PASS_WITH_EXPLICIT_PROTOTYPES',gateC:'PARTIAL',gateD:'READY_WITH_LIMITATIONS',stage1:'PARTIAL',stage2:'PASS_WITH_ORIGINAL_ADMISSION_LIMITS',humanParticipants:0,externalTesters:0,push:false,merge:false,stage3Started:false,checks,graphCoverage:'Unavailable; bounded source fallback. No exhaustive graph claim.',unrun:['unrelated high-school full suite','manual second-pitcher repertoire','left-handed live target consumer','formal scouting/dynamic approach/negotiation'],failedAttemptEvidence:['package-a-attempt-1.json','development-attempts.json']};
 await fs.writeFile(path.join(evidence,'final-verification.json'),JSON.stringify(verification,null,2));
 const rows=[];
 for(const f of [...await files(path.join(root,'alpha')),...await files(path.join(root,'tests/alpha')),...await files(path.join(root,'scripts/alpha')),path.join(root,'Start-Alpha.cmd')]){const bytes=await fs.readFile(f);rows.push({file:path.relative(root,f).replaceAll('\\','/'),bytes:bytes.length,sha256:sha(bytes)});}
 rows.sort((a,b)=>a.file.localeCompare(b.file));await fs.writeFile(path.join(evidence,'alpha-manifest.json'),JSON.stringify({version:'bhp-integrated-alpha/0.1',runtimeDigest:verification.runtimeDigest,implementationDigest:sha(JSON.stringify(rows.map(({file,sha256})=>({file,sha256})))),files:rows},null,2));
 const diff=git(root,['diff','--stat','33abdcb151d0a6becef640aab778a87ce3cbec68','--','alpha','tests/alpha','scripts/alpha','docs/game-design/behind-home-plate/integrated-match-alpha-v0-1','Start-Alpha.cmd','.gitattributes','.gitignore']);
 await fs.writeFile(path.join(evidence,'diff-summary.txt'),'Imported baseline is tracked separately in baseline.json; exact original bytes, not a newly written engine.\n\nNew Alpha/validation/delivery scope at code checkpoint:\n'+diff);
 console.log(JSON.stringify({status:verification.status,overall:verification.overall,checks:checks.length,sourcePreserved:true,branch,codeCheckpoint,manifestFiles:rows.length}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
