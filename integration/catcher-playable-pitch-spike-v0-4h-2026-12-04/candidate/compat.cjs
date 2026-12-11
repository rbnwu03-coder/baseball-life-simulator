'use strict';
const path=require('node:path'),root=path.resolve(__dirname,'../../catcher-decision-ui-v0-4f-2026-12-03/candidate');let verified=null;
function verify(){const i=require(path.join(root,'bip-runtime/integrity.cjs'));i.verify();const d=i.digest();if(d!=='a9a2088d3223fa582a5141cac0aa5a0807e9c4ae18e555d78e380fc3d0b2d78e')throw Error('F_COMPATIBILITY_RUNTIME_DRIFT');verified=d;return d;}
function digest(){return verified===null?verify():verified;}
module.exports=Object.freeze({root,verify,digest,load:file=>{digest();return require(path.join(root,file));}});
