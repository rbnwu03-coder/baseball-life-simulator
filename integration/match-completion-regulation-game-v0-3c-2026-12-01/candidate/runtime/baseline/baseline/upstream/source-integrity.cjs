'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const root=__dirname,sha=x=>createHash('sha256').update(x).digest('hex');
function verify(){const raw=fs.readFileSync(path.join(root,'mental-source-manifest.json')),pin=require('./release-pin.cjs');if(sha(raw)!==pin.manifestSha256)throw Error('MENTAL_SOURCE_MANIFEST_DRIFT');const m=JSON.parse(raw);
 for(const e of m.files){if(!/^[a-z-]+\.cjs$/.test(e.file)||sha(fs.readFileSync(path.join(root,e.file)))!==e.sha256)throw Error('MENTAL_SOURCE_IMPLEMENTATION_DRIFT:'+e.file);}
 if(require('./baseline/shared/source-integrity.cjs').runtimeDigest()!==m.baselineDigest)throw Error('MENTAL_SOURCE_BASELINE_DRIFT');return m;}
function digest(){const m=verify();return sha(JSON.stringify(m));}
module.exports=Object.freeze({verify,digest});
