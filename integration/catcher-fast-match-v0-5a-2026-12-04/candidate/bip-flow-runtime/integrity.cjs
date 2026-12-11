'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),Module=require('node:module');
const root=path.resolve(__dirname,'..'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const manifestFile=path.join(root,'segment-manifest.json'),pinFile=path.join(root,'segment-pin.cjs');
const key=file=>process.platform==='win32'?path.resolve(file).toLowerCase():path.resolve(file),rootPrefix=key(root)+path.sep;
let cached=null,seal=null,auditing=false,loaderInstalled=false;
const counts={fullAudits:0,residentChecks:0,lazyLoads:0,rejectedLoads:0,verifiedVmSourceReads:0,verifiedVmSourceRejects:0};

// The loader seals only this candidate root. Existing loaders (including the
// JSON BOM handling and declared test instrumentation) retain their semantics.
// Archived candidates and unrelated roots keep their own integrity boundaries.
function installLoader(){
 if(loaderInstalled)return;
 const previous={'.js':Module._extensions['.js'],'.cjs':Module._extensions['.cjs']||Module._extensions['.js'],'.json':Module._extensions['.json']};
 for(const extension of ['.js','.cjs','.json']){
  const forward=previous[extension];
  Module._extensions[extension]=function loadPinnedModule(mod,filename){
   const absolute=key(filename);
   if(absolute.startsWith(rootPrefix)){
    try{
     if(!seal)throw Error('RESIDENT_RUNTIME_NOT_ADMITTED');
     const expected=absolute===key(manifestFile)?seal.manifestSha256:absolute===key(pinFile)?seal.pinSha256:seal.files.get(absolute);
     if(!expected)throw Error('RESIDENT_UNLISTED_MODULE:'+path.relative(root,filename));
     if(sha(fs.readFileSync(filename))!==expected)throw Error('RESIDENT_LAZY_SOURCE_DRIFT:'+path.relative(root,filename));
     counts.lazyLoads++;
    }catch(error){counts.rejectedLoads++;throw error;}
   }
   return forward(mod,filename);
  };
 }
 loaderInstalled=true;
}

// Full admission remains the audit/cold boundary: every own file and every
// archived dependency pin is checked before any resident seal is installed.
function verify(){
 if(auditing)throw Error('REENTRANT_SEGMENT_RUNTIME_ADMISSION');
 auditing=true;
 try{
  const bytes=fs.readFileSync(manifestFile),pinBytes=fs.readFileSync(pinFile),manifestSha256=sha(bytes);
  if(manifestSha256!==require('../segment-pin.cjs').manifestSha256)throw Error('SEGMENT_MANIFEST_DRIFT');
  const m=JSON.parse(bytes),files=new Map();
  for(const file of m.files){
   const target=path.resolve(root,file.file),absolute=key(target);
   if(!absolute.startsWith(rootPrefix)||sha(fs.readFileSync(target))!==file.sha256)throw Error('SEGMENT_RUNTIME_SOURCE_DRIFT:'+file.file);
   if(files.has(absolute))throw Error('SEGMENT_MANIFEST_DUPLICATE_PATH:'+file.file);
   files.set(absolute,file.sha256);
  }
  if(require('../baseline.cjs').load('bip-runtime/integrity.cjs').digest()!==m.legacyRuntimeDigest)throw Error('SEGMENT_LEGACY_RUNTIME_DRIFT');
  if(require('../previous.cjs').verify()!==m.previousRuntimeDigest)throw Error('PREVIOUS_RUNTIME_DRIFT');
  if(require('../compat.cjs').verify()!==m.compatRuntimeDigest)throw Error('F_COMPAT_RUNTIME_DRIFT');
  if(require('../compat-h.cjs').verify()!==m.hRuntimeDigest)throw Error('H_COMPAT_RUNTIME_DRIFT');
  if(require('../compat-g.cjs').verify()!==m.gRuntimeDigest)throw Error('G_COMPAT_RUNTIME_DRIFT');
  cached=manifestSha256;seal=Object.freeze({manifestSha256,pinSha256:sha(pinBytes),files});
  installLoader();counts.fullAudits++;return m;
 }finally{auditing=false;}
}

// Resident transactions execute admitted loaded code. They check both immutable
// seal files each time; newly required CJS/JSON is checked by the scoped loader.
// This is not a replacement for full disk/dependency audits at cold boundaries.
function resident(){
 if(!seal)verify();
 if(sha(fs.readFileSync(manifestFile))!==seal.manifestSha256)throw Error('RESIDENT_SEGMENT_MANIFEST_DRIFT');
 if(sha(fs.readFileSync(pinFile))!==seal.pinSha256)throw Error('RESIDENT_SEGMENT_PIN_DRIFT');
 counts.residentChecks++;return cached;
}
// VM adapters receive these exact checked bytes; their approved in-memory
// observation/actor adapters remain responsible for any subsequent derivation.
function readVerified(relative){
 try{
  resident();
  if(typeof relative!=='string'||relative.length===0||path.isAbsolute(relative))throw Error('RESIDENT_VM_SOURCE_RELATIVE_PATH_REQUIRED');
  const filename=path.resolve(root,relative),absolute=key(filename);
  if(!absolute.startsWith(rootPrefix))throw Error('RESIDENT_VM_SOURCE_ESCAPED_ROOT');
  const expected=seal.files.get(absolute);
  if(!expected)throw Error('RESIDENT_VM_SOURCE_UNLISTED:'+relative);
  const bytes=fs.readFileSync(filename);
  if(sha(bytes)!==expected)throw Error('RESIDENT_VM_SOURCE_DRIFT:'+relative);
  counts.verifiedVmSourceReads++;return bytes;
 }catch(error){counts.verifiedVmSourceRejects++;throw error;}
}
function digest(){if(!cached)verify();return cached;}
module.exports=Object.freeze({verify,resident,readVerified,digest,runtimeDigest:digest,acceptsRuntimeDigest:x=>x===digest(),telemetry:()=>Object.freeze({...counts})});
