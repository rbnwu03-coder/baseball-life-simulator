'use strict';
const sources=new Map();
function registerSourceOnly(s){const {P}=require('../runtime/baseline/baseline/upstream/baseline/portable-runtime.cjs').WorldResult,old=sources.get(s.digest);P.check(!old||P.J.equal(old,s),'SEGMENT_SOURCE_DIGEST_CONFLICT');sources.set(s.digest,P.J.freeze(P.J.copy(s)));return s;}
function register(s){require('./segment-source.cjs').validateSource(s);return registerSourceOnly(s);}
function get(digest){return sources.get(digest)||null;}
function baseFor(admissionDigest){const found=[...sources.values()].find(s=>s.segmentAdmission.digest===admissionDigest);if(!found)throw Error('SEGMENT_REPERTOIRE_NOT_ADMITTED');return found.baseSource;}
module.exports=Object.freeze({register,registerSourceOnly,get,baseFor});
