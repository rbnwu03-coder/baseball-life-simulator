'use strict';
const path=require('node:path'),root=path.resolve(__dirname,'../../catcher-interaction-latency-v0-4d-2026-12-02/candidate');
let verified=null;
function verify(){const i=require(path.join(root,'bip-runtime/integrity.cjs'));i.verify();verified=i.digest();return verified;}
function load(file){if(verified===null)verify();return require(path.join(root,file));}
function digest(){if(verified===null)verify();return verified;}
module.exports=Object.freeze({root,load,digest,verify});
