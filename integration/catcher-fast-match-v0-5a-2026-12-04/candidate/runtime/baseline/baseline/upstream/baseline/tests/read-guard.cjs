'use strict';
// Test instrumentation complements Node's enforced FS permission model.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),{fileURLToPath}=require('node:url');
const original={readFileSync:fs.readFileSync,writeFileSync:fs.writeFileSync,realpathSync:fs.realpathSync,openSync:fs.openSync};
const roots=JSON.parse(process.env.BHP_ALLOWED_ROOTS||'[]').map(x=>path.resolve(x)),reads=new Set(),modules=new Set(),blocked=[];
function allowed(value){if(typeof value==='number')return;const file=path.resolve(value instanceof URL?fileURLToPath(value):String(value));if(!roots.some(root=>file===root||file.startsWith(root+path.sep))){blocked.push(file);throw Error('PORTABLE_READ_OUTSIDE_ROOT:'+file);}reads.add(file);}
fs.readFileSync=function(file,...args){allowed(file);return original.readFileSync.call(this,file,...args);};
fs.openSync=function(file,...args){allowed(file);return original.openSync.call(this,file,...args);};
for(const key of ['readFile','readdirSync','readdir','statSync','stat','lstatSync','lstat','existsSync','accessSync','access','createReadStream']){const fn=fs[key];fs[key]=function(file,...args){allowed(file);return fn.call(this,file,...args);};}
for(const key of ['readFile','readdir','stat','lstat','access','open']){const fn=fs.promises[key];fs.promises[key]=function(file,...args){allowed(file);return fn.call(this,file,...args);};}
const resolve=Module._resolveFilename;Module._resolveFilename=function(request,parent,...args){if(!Module.isBuiltin(request)){if(path.isAbsolute(request))allowed(request);else if(request.startsWith('.'))allowed(path.resolve(path.dirname(parent.filename),request));else throw Error('PORTABLE_EXTERNAL_PACKAGE_FORBIDDEN:'+request);}const value=resolve.call(this,request,parent,...args);if(path.isAbsolute(value)){allowed(value);modules.add(value);}return value;};
process.on('exit',()=>{if(process.env.BHP_READ_LOG)original.writeFileSync(process.env.BHP_READ_LOG,JSON.stringify({pid:process.pid,node:process.version,roots,reads:[...reads].sort(),modules:[...modules].sort(),blocked,permissionModel:process.permission?.has('fs.read',roots[0])===true},null,2));});
