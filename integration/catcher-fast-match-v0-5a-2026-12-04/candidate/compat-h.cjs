'use strict';
const path=require('node:path'),root=path.resolve(__dirname,'../../catcher-playable-pitch-spike-v0-4h-2026-12-04/candidate');let verified=null;
function verify(){const i=require(path.join(root,'bip-runtime/integrity.cjs'));i.verify();const d=i.digest();if(d!=='5447d041ee66c1029daafdf09175c2aa294a61eb873408ea015403a8cee12726')throw Error('F_COMPATIBILITY_RUNTIME_DRIFT');verified=d;return d;}
function digest(){return verified===null?verify():verified;}
module.exports=Object.freeze({root,verify,digest,load:file=>{digest();return require(path.join(root,file));}});
