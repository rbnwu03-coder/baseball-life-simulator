'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),root=path.resolve(__dirname,'..'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');let cached=null;
function verify(){const bytes=fs.readFileSync(path.join(root,'segment-manifest.json'));if(sha(bytes)!==require('../segment-pin.cjs').manifestSha256)throw Error('SEGMENT_MANIFEST_DRIFT');const m=JSON.parse(bytes);for(const file of m.files){const target=path.resolve(root,file.file);if(!target.startsWith(root+path.sep)||sha(fs.readFileSync(target))!==file.sha256)throw Error('SEGMENT_RUNTIME_SOURCE_DRIFT:'+file.file);}if(require('../baseline.cjs').load('bip-runtime/integrity.cjs').digest()!==m.legacyRuntimeDigest)throw Error('SEGMENT_LEGACY_RUNTIME_DRIFT');cached=sha(bytes);return m;}
function digest(){if(!cached)verify();return cached;}
module.exports=Object.freeze({verify,digest,runtimeDigest:digest,acceptsRuntimeDigest:x=>x===digest()});
