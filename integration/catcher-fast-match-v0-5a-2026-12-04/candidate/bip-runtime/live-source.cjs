'use strict';
// A Source capability is minted only by complete admission. It contains no
// serialized trust bit and is usable only in a synchronous Owner scope.
const {P,J}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult;
const {check}=P,{copy,equal,freeze}=J;
const handles=new WeakMap();let current=null;
function without(fn){const previous=current;current=null;try{return fn();}finally{current=previous;}}
function create(source){return without(()=>{
 const C=require('./contract.cjs'),A=require('./authority.cjs'),R=require('./repertoire.cjs'),G=require('./targets.cjs'),I=require('./integrity.cjs');
 C.validateSource(source);
 check(source.implementationDigest===I.digest()&&(source.version===require('./first-source.cjs').VERSION||source.version===require('./segment-source.cjs').SOURCE),'LIVE_SOURCE_CURRENT_RUNTIME_REQUIRED');
 const canonical=freeze(copy(source)),authority=A.validate(canonical),repertoire=R.validateBase(canonical.repertoireAdmission,canonical.baseSource),targetContract=G.validate(canonical.targetContract,canonical.baseSource,canonical.segmentAdmission||null);
 const compiled=freeze({source:canonical,baseSource:canonical.baseSource,runtimeDigest:canonical.implementationDigest,sourceDigest:canonical.digest,authority:copy(authority),psychologicalBinding:A.psychologicalBinding(canonical),repertoire:copy(repertoire),repertoirePin:A.repertoirePin(canonical),repertoireDTO:R.dto(repertoire),targetContract:copy(targetContract),targetPin:G.pin(canonical)});
 const handle=Object.freeze(Object.create(null));handles.set(handle,{compiled,revoked:false});return handle;
});}
function state(handle){const s=handles.get(handle);check(s&&!s.revoked,'LIVE_SOURCE_HANDLE_INVALID_OR_REVOKED');check(s.compiled.runtimeDigest===require('./integrity.cjs').digest(),'LIVE_SOURCE_RUNTIME_CHANGED');return s;}
function run(handle,fn){const s=state(handle),previous=current;current=s;try{const result=fn();check(!result||typeof result.then!=='function','LIVE_SOURCE_SCOPE_MUST_BE_SYNCHRONOUS');return result;}finally{current=previous;}}
function revoke(handle){const s=handles.get(handle);check(s,'LIVE_SOURCE_HANDLE_INVALID_OR_REVOKED');s.revoked=true;}
function active(){if(!current)return null;check(!current.revoked,'LIVE_SOURCE_HANDLE_INVALID_OR_REVOKED');check(current.compiled.runtimeDigest===require('./integrity.cjs').digest(),'LIVE_SOURCE_RUNTIME_CHANGED');return current.compiled;}
function read(source){const c=active();if(!c||source?.digest!==c.sourceDigest)return null;check(equal(source,c.source),'LIVE_SOURCE_CANONICAL_BODY_MISMATCH');return c;}
function contextForBase(base){const c=active();if(!c||base?.digest!==c.baseSource.digest)return null;check(equal(base,c.baseSource),'LIVE_SOURCE_CANONICAL_BASE_MISMATCH');return c;}
function contextForRepertoire(record){const c=active();if(!c||record?.digest!==c.repertoire.digest)return null;check(equal(record,c.repertoire),'LIVE_SOURCE_CANONICAL_REPERTOIRE_MISMATCH');return c;}
module.exports=Object.freeze({create,run,without,revoke,read,contextForBase,contextForRepertoire});
