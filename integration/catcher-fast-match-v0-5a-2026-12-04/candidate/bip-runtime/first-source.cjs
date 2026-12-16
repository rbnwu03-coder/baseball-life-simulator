'use strict';
// A freshly constructed G Source; immutable historical sources stay historical.
const Old=require('../baseline.cjs').load('bip-runtime/contract.cjs'),OI=require('../baseline.cjs').load('bip-runtime/integrity.cjs');
const {P,J}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult;
const VERSION='professional-fast-match-first-source/0.5-A';
function original(s){const body=J.copy(s);delete body.digest;body.version=Old.SOURCE;body.implementationDigest=OI.digest();body.catcherAuthority=require('./authority.cjs').make(body,s.catcherAuthority.origin);return {...body,digest:P.hash(body)};}
function fromOriginal(s){Old.validateSource(s);const b=J.copy(s);delete b.digest;b.version=VERSION;b.implementationDigest=require('./integrity.cjs').digest();b.catcherAuthority=require('./authority.cjs').make(b,s.catcherAuthority.origin);return J.freeze({...b,digest:P.hash(b)});}
const admitted=new Map();
function audit(s){const {digest,...body}=s;P.check(s.version===VERSION&&digest===P.hash(body)&&s.implementationDigest===require('./integrity.cjs').digest(),'G_FIRST_SOURCE_MISMATCH');Old.validateSource(original(s));P.check(J.equal(s,fromOriginal(original(s))),'G_FIRST_SOURCE_BINDING_MISMATCH');admitted.set(s.digest,J.freeze(J.copy(s)));return s;}
function validate(s){const known=admitted.get(s?.digest);if(known){P.check(J.equal(s,known),'LIVE_SOURCE_BODY_MISMATCH');return s;}return audit(s);}
function makeSource(...args){return fromOriginal(Old.makeSource(...args));}
function initialMatch(s,OPA){validate(s);const m=Old.initialMatch(original(s),OPA);m.professionalSource=J.copy(s);return m;}
module.exports=Object.freeze({VERSION,validate,audit,makeSource,initialMatch});
