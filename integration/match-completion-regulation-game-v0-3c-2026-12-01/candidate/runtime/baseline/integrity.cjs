'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const sha=x=>createHash('sha256').update(x).digest('hex');
function verify(){const raw=fs.readFileSync(path.join(__dirname,'manifest.json'));if(sha(raw)!==require('./release-pin.cjs').manifestSha256)throw Error('DETAILED_MANIFEST_DRIFT');const m=JSON.parse(raw);
 for(const f of m.files)if(!/^[a-z-]+\.cjs$/.test(f.file)||sha(fs.readFileSync(path.join(__dirname,f.file)))!==f.sha256)throw Error('DETAILED_IMPLEMENTATION_DRIFT:'+f.file);
 if(require('./baseline/upstream/source-integrity.cjs').digest()!==m.upstreamDigest)throw Error('DETAILED_UPSTREAM_DRIFT');if(require('./baseline/integrity.cjs').digest()!==m.detailedBaselineDigest)throw Error('DETAILED_BASELINE_DRIFT');require('./baseline/integrity.cjs').verify();return m;}
// The profile digest names this immutable implementation. Verify all actual
// runtime bytes at public transaction boundaries, not at every pure fold step.
let profileDigest=null;
function digest(){if(profileDigest===null)profileDigest=sha(JSON.stringify(verify()));return profileDigest;}
module.exports=Object.freeze({verify,digest});
