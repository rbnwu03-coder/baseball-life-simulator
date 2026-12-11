'use strict';
const path=require('node:path'),root=path.resolve(__dirname,'../../catcher-native-single-v0-4g-2026-12-04/candidate');let verified=null;
function verify(){const i=require(path.join(root,'bip-runtime/integrity.cjs'));i.verify();const d=i.digest();if(d!=='65a1a1cc1dc41e5ff51e00079b07ac890ec1af5851af5bbaffdcc1208d55c30c')throw Error('F_COMPATIBILITY_RUNTIME_DRIFT');verified=d;return d;}
function digest(){return verified===null?verify():verified;}
module.exports=Object.freeze({root,verify,digest,load:file=>{digest();return require(path.join(root,file));}});
