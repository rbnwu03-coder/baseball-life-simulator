'use strict';
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {P,J}=require('./world-result.cjs'),{check,shape,hash}=P;
const Session=require('./session.cjs');
const FORMAT='professional-session-file-commit/0.1',HEAD='professional-session-file-head/0.1';
function createStore({directory,expectedScope,sourceBinding,testOnlyFault=null}={}){
 const root=path.resolve(directory),context=J.freeze({expectedScope:J.copy(expectedScope),sourceBinding:J.copy(sourceBinding)});
 fs.mkdirSync(root,{recursive:true});const file=name=>{check(/^(?:head\.json|writer\.lock|recovery\.lock|(?:generation|commit)-[0-9a-f]{64}\.json|pending-[0-9a-f-]+\.json)$/.test(name),'INVALID_STORE_PATH');return path.join(root,name);};
 const fault=stage=>{if(testOnlyFault)testOnlyFault(J.freeze({classification:'TEST_ONLY_STORAGE_ABORT',stage}));};
 const shaBytes=raw=>require('node:crypto').createHash('sha256').update(raw).digest('hex');
 function parseFile(name){try{return JSON.parse(fs.readFileSync(file(name),'utf8'));}catch{throw Error('SESSION_STORE_INCOMPLETE_OR_CORRUPT');}}
 function readCommit(digest){check(/^[0-9a-f]{64}$/.test(digest),'INVALID_STORE_COMMIT_DIGEST');const c=parseFile('commit-'+digest+'.json');
  shape(c,['format','scope','commandId','parentCommitDigest','payloadDigest','sessionRevision','worldRevision','runtimeRevision'],'INVALID_STORE_COMMIT');
  check(c.format===FORMAT&&hash(c)===digest&&J.equal(c.scope,expectedScope),'SESSION_STORE_COMMIT_MISMATCH');
  check(typeof c.commandId==='string'&&c.commandId.length>0&&c.commandId.length<=160&&/^[0-9a-f]{64}$/.test(c.payloadDigest)&&(c.parentCommitDigest===null||/^[0-9a-f]{64}$/.test(c.parentCommitDigest)),'INVALID_STORE_COMMIT');
  return c;
 }
 function head(){if(!fs.existsSync(file('head.json')))return null;const h=parseFile('head.json');shape(h,['format','commitDigest'],'INVALID_STORE_HEAD');check(h.format===HEAD,'UNSUPPORTED_STORE_HEAD');return {commitDigest:h.commitDigest,commit:readCommit(h.commitDigest)};}
 function read(){const h=head();check(h,'NO_COMMITTED_SESSION_SAVE');let json;try{json=fs.readFileSync(file('generation-'+h.commit.payloadDigest+'.json'),'utf8');}catch{throw Error('SESSION_STORE_INCOMPLETE_OR_CORRUPT');}
  check(shaBytes(json)===h.commit.payloadDigest,'SESSION_STORE_GENERATION_DIGEST_MISMATCH');const e=Session.parse(json,context);
  check(e.sessionRevision===h.commit.sessionRevision&&e.worldRevision===h.commit.worldRevision&&e.runtimeRevision===h.commit.runtimeRevision,'SESSION_STORE_REVISION_MISMATCH');
  return {json,commitDigest:h.commitDigest,commit:h.commit};
 }
 function durableImmutable(name,raw){if(fs.existsSync(file(name))){check(fs.readFileSync(file(name),'utf8')===raw,'SESSION_STORE_IMMUTABLE_COLLISION');return;}
  const pending='pending-'+randomUUID()+'.json',fd=fs.openSync(file(pending),'wx');try{fs.writeFileSync(fd,raw);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}fs.renameSync(file(pending),file(name));
 }
 function commit({commandId,expectedCommitDigest,json}){
  check(typeof commandId==='string'&&commandId.length>0&&commandId.length<=160,'INVALID_SAVE_COMMAND_ID');check(expectedCommitDigest===null||/^[0-9a-f]{64}$/.test(expectedCommitDigest),'EXPECTED_SAVE_COMMIT_REQUIRED');
  const e=Session.parse(json,context),payloadDigest=shaBytes(json);Session.verifyJSON(json,context);let lock;
  try{lock=fs.openSync(file('writer.lock'),'wx');}catch{
   let recovery;try{recovery=fs.openSync(file('recovery.lock'),'wx');}catch{throw Error('SESSION_STORE_WRITER_BUSY');}
   try{let abandoned;try{abandoned=JSON.parse(fs.readFileSync(file('writer.lock'),'utf8'));}catch{throw Error('SESSION_STORE_LOCK_RECOVERY_BLOCKED');}
    check(Number.isSafeInteger(abandoned.pid)&&abandoned.pid>0&&typeof abandoned.token==='string'&&J.equal(abandoned.scope,expectedScope),'SESSION_STORE_LOCK_RECOVERY_BLOCKED');
    let dead=false;try{process.kill(abandoned.pid,0);}catch(e){dead=e.code==='ESRCH';}
    check(dead,'SESSION_STORE_WRITER_BUSY');
    fs.unlinkSync(file('writer.lock'));try{lock=fs.openSync(file('writer.lock'),'wx');}catch{throw Error('SESSION_STORE_WRITER_BUSY');}
   }finally{fs.closeSync(recovery);fs.unlinkSync(file('recovery.lock'));}
  }
  try{fs.writeFileSync(lock,JSON.stringify({pid:process.pid,token:randomUUID(),scope:expectedScope}));fs.fsyncSync(lock);
   const h=head();if(h)read();let ancestor=h?.commitDigest||null;
   while(ancestor){const c=readCommit(ancestor);if(c.commandId===commandId){check(c.payloadDigest===payloadDigest,'SAVE_COMMAND_ID_PAYLOAD_CONFLICT');return J.freeze({created:false,commitDigest:ancestor,headCommitDigest:h.commitDigest,payloadDigest,committed:true});}ancestor=c.parentCommitDigest;}
   check((h?.commitDigest||null)===expectedCommitDigest,'STALE_SAVE_COMMIT');
   if(h){const old=read().json,a=Session.parse(old,context);
    check(e.sessionRevision>=a.sessionRevision&&e.worldRevision>=a.worldRevision&&e.runtimeRevision>=a.runtimeRevision,'STALE_SESSION_SAVE');
    check(e.runtimeSnapshot.sourceDigest===a.runtimeSnapshot.sourceDigest,'SESSION_STORE_SOURCE_CONFLICT');
    Session.extension(a.worldState,e.worldState,e.runtimeSnapshot.matchId);
    const prior=a.runtimeSnapshot.match.simulationLog,next=e.runtimeSnapshot.match.simulationLog;
    check(next.length>=prior.length&&J.equal(next.slice(0,prior.length),prior),'SESSION_STORE_RUNTIME_HISTORY_CONFLICT');
    if(e.sessionRevision===a.sessionRevision)check(json===old,'SESSION_STORE_EQUAL_REVISION_CONFLICT');
    if(json===old)return J.freeze({created:false,commitDigest:h.commitDigest,headCommitDigest:h.commitDigest,payloadDigest,committed:true});
   }
   fault('before-generation');durableImmutable('generation-'+payloadDigest+'.json',json);fault('after-generation-before-commit');
   const record={format:FORMAT,scope:J.copy(expectedScope),commandId,parentCommitDigest:h?.commitDigest||null,payloadDigest,sessionRevision:e.sessionRevision,worldRevision:e.worldRevision,runtimeRevision:e.runtimeRevision},digest=hash(record);
   durableImmutable('commit-'+digest+'.json',JSON.stringify(record));fault('after-commit-before-head');
   const pending='pending-'+randomUUID()+'.json',fd=fs.openSync(file(pending),'wx');try{fs.writeFileSync(fd,JSON.stringify({format:HEAD,commitDigest:digest}));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
   fault('before-head-rename');fs.renameSync(file(pending),file('head.json'));fault('after-head-commit-before-return');
   return J.freeze({created:true,commitDigest:digest,headCommitDigest:digest,payloadDigest,committed:true});
  }finally{fs.closeSync(lock);fs.unlinkSync(file('writer.lock'));}
 }
 return Object.freeze({commit,read,head:()=>head()?.commitDigest||null,directory:root});
}
module.exports=Object.freeze({FORMAT,HEAD,createStore});
