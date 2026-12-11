'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{createHash}=require('node:crypto');
const SLOT='pc:single-pa:test-only',FORMAT='pc-catcher-fixed-json-slot/0.1',hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
function createStore(directory){const root=path.resolve(directory),file=path.join(root,'test-only-slot.json'),temp=path.join(root,'test-only-slot.pending');let lastSaved=null;
 return {async write(id,value){if(id!==SLOT)throw Error('FIXED_SLOT_ONLY');await fs.mkdir(root,{recursive:true});const body={format:FORMAT,record:value},envelope={...body,checksum:hash(body)};await fs.writeFile(temp,JSON.stringify(envelope),'utf8');await fs.rename(temp,file);lastSaved={status:'saved',format:FORMAT};},async read(id){if(id!==SLOT)throw Error('FIXED_SLOT_ONLY');let text;try{const st=await fs.stat(file);if(st.size>32*1024*1024)throw Error('SLOT_TOO_LARGE');text=await fs.readFile(file,'utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}const e=JSON.parse(text);if(e.format!==FORMAT||e.checksum!==hash({format:e.format,record:e.record}))throw Error('SLOT_CHECKSUM_MISMATCH');return e.record;},async available(){try{await fs.access(file);return true;}catch{return false;}},status:()=>lastSaved};
}
module.exports={SLOT,FORMAT,createStore};
