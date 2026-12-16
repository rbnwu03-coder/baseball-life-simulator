'use strict';
const {fs,path,sha}=require('./platform.cjs'),root=path.resolve(__dirname,'..');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const hash=v=>sha(JSON.stringify(canonical(v)));
const check=(ok,code)=>{if(!ok){const e=Error(code);e.code=code;throw e;}};
function relative(name){check(typeof name==='string'&&!path.isAbsolute(name)&&!name.split(/[\\/]/).some(p=>p==='..')&&!name.includes(':'),'INVALID_PORTABLE_RESOURCE');return path.join(root,...name.split('/'));}
function manifest(){const raw=fs.readFileSync(relative('source-manifest.json')),pin=require('../release-pin.cjs');check(sha(raw)===pin.manifestSha256,'PORTABLE_MANIFEST_DIGEST_MISMATCH');const m=JSON.parse(raw);check(m.format==='professional-portable-source-manifest/0.1','UNSUPPORTED_PORTABLE_MANIFEST');return m;}
function verify(includeTestSupport=false){const m=manifest();for(const e of m.files.filter(e=>includeTestSupport||e.role==='runtime')){const f=relative(e.file);check(fs.realpathSync(f).startsWith(fs.realpathSync(root)+path.sep),'PORTABLE_RESOURCE_ESCAPED_ROOT');check(sha(fs.readFileSync(f))===e.sha256,'PORTABLE_SOURCE_DRIFT:'+e.file);}return m;}
function runtimeDigest(){const m=verify();return hash({format:'professional-portable-runtime-profile/0.1',version:m.candidateVersion,files:m.files.filter(e=>e.role==='runtime').map(({file,sha256})=>({file,sha256}))});}
function legacy46Digest(){const m=verify();return hash({scripts:m.compatibility.s46.scripts,modules:m.compatibility.s46.modules});}
function acceptsRuntimeDigest(digest){return digest===runtimeDigest()||digest===legacy46Digest();}
function readVerified(name){const m=manifest(),entry=m.files.find(e=>e.file===name);check(entry,'UNDECLARED_PORTABLE_RESOURCE');const raw=fs.readFileSync(relative(name));check(sha(raw)===entry.sha256,'PORTABLE_SOURCE_DRIFT:'+name);return raw;}
module.exports=Object.freeze({root,verify,verifyDistribution:()=>verify(true),runtimeDigest,legacy46Digest,acceptsRuntimeDigest,readVerified});
